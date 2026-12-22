import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { WorkshopRepository } from '../../domain/workshop.repository';
import { Brand } from '../../shared/brand';
import { CANCELLATION, LegalBlock, LegalPage, PRIVACY, TERMS, WITHDRAWAL_INTRO } from './legal-content';

const PAGES: Record<string, LegalPage> = { terms: TERMS, privacy: PRIVACY, withdrawal: CANCELLATION };

@Component({
  selector: 'app-legal',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, Brand, ReactiveFormsModule, NgTemplateOutlet],
  template: `
    <div class="section section--cream">
      <div class="container legal">
        <a routerLink="/"><app-brand /></a>
        <h1>{{ page.title }}</h1>

        <ng-container [ngTemplateOutlet]="blocksTpl" [ngTemplateOutletContext]="{ $implicit: page.blocks }" />

        @if (isWithdrawal) {
          <ng-container [ngTemplateOutlet]="blocksTpl" [ngTemplateOutletContext]="{ $implicit: intro }" />

          @if (code()) {
            <div class="wd__done" role="status">
              <h3>Recibimos tu solicitud</h3>
              <p>Tu código de identificación es:</p>
              <p class="wd__code">{{ code() }}</p>
              <p>También te lo enviamos por correo electrónico. Guardalo para cualquier consulta.</p>
            </div>
          } @else {
            <form class="wd" [formGroup]="form" (ngSubmit)="submit()" novalidate>
              <label>Nombre y apellido
                <input formControlName="fullName" autocomplete="name" [attr.aria-invalid]="invalid('fullName')" />
                @if (invalid('fullName')) { <small class="err">Ingresá tu nombre y apellido.</small> }
              </label>
              <label>Correo electrónico utilizado en la inscripción
                <input type="email" formControlName="email" autocomplete="email" inputmode="email" [attr.aria-invalid]="invalid('email')" />
                @if (invalid('email')) { <small class="err">Ingresá un email válido.</small> }
              </label>
              <label>Teléfono (WhatsApp)
                <input type="tel" formControlName="phone" autocomplete="tel" inputmode="tel" [attr.aria-invalid]="invalid('phone')" />
                @if (invalid('phone')) { <small class="err">Ingresá un teléfono válido.</small> }
              </label>
              <button type="submit" class="btn" [disabled]="busy()">
                {{ busy() ? 'Enviando…' : 'Solicitar arrepentimiento' }}
              </button>
              @if (error()) { <p class="err" role="alert">{{ error() }}</p> }
            </form>
          }
        }

        <a class="btn btn--ghost" routerLink="/">Volver al inicio</a>
      </div>
    </div>

    <ng-template #blocksTpl let-blocks>
      @for (b of blocks; track $index) {
        @switch (b.t) {
          @case ('h2') { <h2>{{ b.text }}</h2> }
          @case ('h3') { <h3>{{ b.text }}</h3> }
          @case ('ul') {
            <ul>@for (i of b.items; track i) { <li>{{ i }}</li> }</ul>
          }
          @default { <p>{{ b.text }}</p> }
        }
      }
    </ng-template>
  `,
  styles: `
    .legal { max-width: 46rem; display: flex; flex-direction: column; align-items: flex-start; gap: 1rem; }
    h1 { font-size: clamp(2rem, 6vw, 3.4rem); margin-top: 1.5rem; }
    h2 { font-size: clamp(1.3rem, 4vw, 1.8rem); margin-top: 1.5rem; }
    h3 { font-size: 1.1rem; margin-top: 1rem; }
    .legal p { margin: 0; }
    .legal ul { display: grid; gap: 0.4rem; padding-left: 1.2rem; list-style: disc; }
    .wd { display: grid; gap: 1rem; width: 100%; padding: 1.2rem; border: 2px solid var(--ink); border-radius: var(--radius); background: var(--white); }
    .wd label { display: grid; gap: 0.35rem; font-weight: 600; }
    .wd input { width: 100%; padding: 0.8rem; border: 2px solid var(--ink); border-radius: var(--radius); font: inherit; font-size: 1rem; }
    .wd input[aria-invalid='true'] { border-color: var(--red); }
    .err { color: var(--red); font-weight: 600; }
    .wd__done { width: 100%; padding: 1.2rem; border: 2px solid var(--ink); border-radius: var(--radius); background: var(--white); display: grid; gap: 0.6rem; }
    .wd__code { font-family: var(--font-display); font-size: 1.8rem; color: var(--red); letter-spacing: 0.04em; }
  `,
})
export class Legal {
  private readonly repository = inject(WorkshopRepository);
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly pageKey: string = inject(ActivatedRoute).snapshot.data['page'];

  protected readonly page = PAGES[this.pageKey] ?? TERMS;
  protected readonly isWithdrawal = this.pageKey === 'withdrawal';
  protected readonly intro: LegalBlock[] = WITHDRAWAL_INTRO;

  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly code = signal<string | null>(null);

  protected readonly form = this.fb.group({
    fullName: ['', [Validators.required, Validators.maxLength(120), Validators.pattern(/^[\p{L}][\p{L}\s.'-]*$/u)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(120)]],
    phone: ['', [Validators.required, Validators.pattern(/^[+\d][\d\s()-]{6,19}$/)]],
  });

  protected invalid(name: keyof typeof this.form.controls): boolean {
    const c = this.form.controls[name];
    return c.invalid && (c.touched || c.dirty);
  }

  protected async submit(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.busy.set(true);
    this.error.set(null);
    try {
      const res = await this.repository.requestWithdrawal(this.form.getRawValue());
      this.code.set(res.code);
    } catch {
      this.error.set('No pudimos enviar tu solicitud. Probá de nuevo en unos minutos.');
    } finally {
      this.busy.set(false);
    }
  }
}
