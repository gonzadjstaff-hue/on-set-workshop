import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  HostListener,
  computed,
  effect,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { WORKSHOP } from '../../core/workshop.config';
import { SalesService } from '../../core/sales.service';
import { BuyerData, PaymentMethod } from '../../domain/models';
import { REGISTRATION_ERROR_MESSAGES, RegistrationError } from '../../domain/errors';
import { WorkshopRepository } from '../../domain/workshop.repository';
import { formatARS } from '../../shared/format';
import { CheckoutService } from './checkout.service';

type Step = 'data' | 'method' | 'mercadopago' | 'transfer' | 'done';

@Component({
  selector: 'app-checkout',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './checkout.html',
  styleUrl: './checkout.css',
})
export class Checkout {
  private readonly service = inject(CheckoutService);
  private readonly repository = inject(WorkshopRepository);
  private readonly sales = inject(SalesService);
  private readonly document = inject(DOCUMENT);
  private readonly fb = inject(FormBuilder).nonNullable;

  protected readonly pay = WORKSHOP.payment;
  protected readonly fmt = formatARS;
  protected readonly discountPercent = Math.round(WORKSHOP.payment.transferDiscount * 100);
  protected readonly isOpen = this.service.isOpen;
  protected readonly step = signal<Step>('data');
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly method = signal<PaymentMethod | null>(null);
  protected readonly registrationId = signal<string | null>(null);
  protected readonly paymentUrl = signal<string>(WORKSHOP.payment.mercadoPagoUrl);
  protected readonly amount = signal<number | null>(null);
  protected readonly file = signal<File | null>(null);
  protected readonly copied = signal<string | null>(null);

  protected readonly price = computed(() => {
    const s = this.sales.sales();
    return this.amount() ?? (s.status === 'open' ? s.tier.price : null);
  });
  protected readonly transferPrice = computed(() => {
    const s = this.sales.sales();
    return s.status === 'open' ? Math.round(s.tier.price * (1 - this.pay.transferDiscount)) : null;
  });
  protected readonly stepNumber = computed(
    () => ({ data: 1, method: 2, mercadopago: 3, transfer: 3, done: 3 })[this.step()],
  );

  protected readonly form = this.fb.group({
    firstName: ['', [Validators.required, Validators.maxLength(60)]],
    lastName: ['', [Validators.required, Validators.maxLength(60)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(120)]],
    phone: ['', [Validators.required, Validators.pattern(/^[+\d][\d\s()-]{6,19}$/)]],
    age: [null as number | null, [Validators.required, Validators.min(10), Validators.max(99)]],
    city: ['', [Validators.required, Validators.maxLength(80)]],
    experience: ['', [Validators.required, Validators.maxLength(400)]],
    camera: ['', [Validators.required, Validators.maxLength(120)]],
    dietary: ['', [Validators.maxLength(200)]],
    acceptTerms: [false, Validators.requiredTrue],
    acceptMarketing: [true],
  });

  private readonly dialog = viewChild<ElementRef<HTMLElement>>('dialog');

  constructor() {
    effect(() => {
      const open = this.isOpen();
      this.document.body.style.overflow = open ? 'hidden' : '';
      if (open) queueMicrotask(() => this.dialog()?.nativeElement.focus());
    });
    inject(DestroyRef).onDestroy(() => (this.document.body.style.overflow = ''));
  }

  @HostListener('document:keydown.escape')
  protected close(): void {
    this.service.close();
  }

  protected invalid(name: keyof typeof this.form.controls): boolean {
    const c = this.form.controls[name];
    return c.invalid && (c.touched || c.dirty);
  }

  protected async submitData(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.error.set(null);
    const v = this.form.getRawValue();
    // Captura temprana: el contacto queda guardado aunque la persona no termine de pagar.
    this.repository
      .saveLead({
        firstName: v.firstName,
        lastName: v.lastName,
        email: v.email,
        phone: v.phone,
        acceptMarketing: v.acceptMarketing,
      })
      .catch(() => undefined);
    this.step.set('method');
  }

  protected async choose(method: PaymentMethod): Promise<void> {
    this.busy.set(true);
    this.error.set(null);
    try {
      const result = await this.repository.createRegistration(this.form.getRawValue() as BuyerData, method);
      this.method.set(method);
      this.registrationId.set(result.registrationId);
      this.amount.set(result.amount ?? null);
      if (result.paymentUrl) this.paymentUrl.set(result.paymentUrl);
      this.step.set(method === 'mercadopago' ? 'mercadopago' : 'transfer');
    } catch (e) {
      this.error.set(this.messageFor(e));
    } finally {
      this.busy.set(false);
    }
  }

  protected onFile(event: Event): void {
    const input = event.target as HTMLInputElement;
    const f = input.files?.[0] ?? null;
    this.error.set(null);
    this.file.set(null);
    if (!f) return;
    if (!this.pay.receiptTypes.includes(f.type)) {
      this.error.set('El comprobante tiene que ser una imagen (JPG, PNG, WEBP) o un PDF.');
      input.value = '';
      return;
    }
    if (f.size > this.pay.receiptMaxMb * 1024 * 1024) {
      this.error.set(`El archivo supera los ${this.pay.receiptMaxMb} MB.`);
      input.value = '';
      return;
    }
    this.file.set(f);
  }

  protected async sendReceipt(): Promise<void> {
    const f = this.file();
    const id = this.registrationId();
    if (!f || !id) {
      this.error.set('Adjuntá tu comprobante para continuar.');
      return;
    }
    this.busy.set(true);
    this.error.set(null);
    try {
      await this.repository.uploadReceipt(id, f);
      this.step.set('done');
    } catch (e) {
      this.error.set(this.messageFor(e));
    } finally {
      this.busy.set(false);
    }
  }

  private messageFor(e: unknown): string {
    return REGISTRATION_ERROR_MESSAGES[e instanceof RegistrationError ? e.code : 'UNKNOWN'];
  }

  protected async copy(label: string, value: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(value);
      this.copied.set(label);
      setTimeout(() => this.copied.set(null), 1800);
    } catch {
      /* el usuario puede copiar a mano */
    }
  }

  protected back(): void {
    this.error.set(null);
    this.amount.set(null);
    this.step.set(this.step() === 'method' ? 'data' : 'method');
    this.file.set(null);
  }
}
