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
import { AnalyticsService } from '../../core/analytics.service';
import { WORKSHOP } from '../../core/workshop.config';
import { SalesService } from '../../core/sales.service';
import { BuyerData } from '../../domain/models';
import { REGISTRATION_ERROR_MESSAGES, RegistrationError } from '../../domain/errors';
import { WorkshopRepository } from '../../domain/workshop.repository';
import { formatARS } from '../../shared/format';
import { CheckoutService } from './checkout.service';

type Step = 'data' | 'pay';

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
  private readonly analytics = inject(AnalyticsService);
  private readonly document = inject(DOCUMENT);
  private readonly fb = inject(FormBuilder).nonNullable;

  protected readonly fmt = formatARS;
  protected readonly isOpen = this.service.isOpen;
  protected readonly step = signal<Step>('data');
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly paymentUrl = signal<string>(WORKSHOP.payment.mercadoPagoUrl);
  protected readonly amount = signal<number | null>(null);

  protected readonly price = computed(() => {
    const s = this.sales.sales();
    return this.amount() ?? (s.status === 'open' ? s.tier.price : null);
  });
  protected readonly stepNumber = computed(() => (this.step() === 'data' ? 1 : 2));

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
    this.busy.set(true);
    try {
      const result = await this.repository.createRegistration(v as BuyerData);
      this.amount.set(result.amount ?? null);
      if (result.paymentUrl) this.paymentUrl.set(result.paymentUrl);
      this.step.set('pay');
      this.analytics.track('reserva_creada', result.amount);
    } catch (e) {
      this.error.set(this.messageFor(e));
    } finally {
      this.busy.set(false);
    }
  }

  private messageFor(e: unknown): string {
    return REGISTRATION_ERROR_MESSAGES[e instanceof RegistrationError ? e.code : 'UNKNOWN'];
  }

  protected goToPayment(): void {
    this.analytics.track('ir_a_mercado_pago');
  }

  protected back(): void {
    this.error.set(null);
    this.amount.set(null);
    this.step.set('data');
  }
}
