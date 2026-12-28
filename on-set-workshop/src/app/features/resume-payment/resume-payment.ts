import { DOCUMENT } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { REGISTRATION_ERROR_MESSAGES, RegistrationError } from '../../domain/errors';
import { WorkshopRepository } from '../../domain/workshop.repository';
import { Brand } from '../../shared/brand';
import { formatARS } from '../../shared/format';

@Component({
  selector: 'app-resume-payment',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, Brand],
  template: `
    <div class="section section--cream">
      <div class="container pay">
        <a routerLink="/"><app-brand /></a>
        <h1>Completá tu pago</h1>
        @if (newPrice(); as p) {
          <p class="lead">El valor con el que habías reservado ya no está disponible. El valor actual es <strong>{{ fmt(p.amount) }}</strong>.</p>
          <a class="btn" [href]="p.paymentUrl">Pagar {{ fmt(p.amount) }}</a>
        } @else if (!id) {
          <p class="lead">Este enlace no es válido. Podés inscribirte de nuevo desde la página principal.</p>
        } @else {
          <p class="lead">Tus datos ya están guardados. Al continuar te reservamos el lugar por un tiempo limitado y te llevamos a Mercado Pago.</p>
          <button type="button" class="btn" [disabled]="busy()" (click)="resume(id)">
            {{ busy() ? 'Preparando tu pago…' : 'Continuar al pago' }}
          </button>
        }
        @if (error(); as e) {
          <p class="err" role="alert">{{ e }}</p>
        }
        <a class="btn btn--ghost" routerLink="/">Volver al inicio</a>
      </div>
    </div>
  `,
  styles: `
    .pay { display: grid; gap: 1.25rem; justify-items: start; max-width: 40rem; }
    .pay h1 { margin: 1rem 0 0; }
    .pay p { margin: 0; }
    .err { color: #b50909; font-weight: 600; }
  `,
})
export class ResumePayment {
  private readonly repository = inject(WorkshopRepository);
  private readonly document = inject(DOCUMENT);

  protected readonly fmt = formatARS;
  protected readonly id = this.readId();
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly newPrice = signal<{ amount: number; paymentUrl: string } | null>(null);

  protected async resume(id: string): Promise<void> {
    this.error.set(null);
    this.busy.set(true);
    try {
      const { amount, priceChanged, paymentUrl } = await this.repository.resumeRegistration(id);
      if (!paymentUrl) throw new RegistrationError('UNKNOWN');
      if (priceChanged) {
        this.newPrice.set({ amount, paymentUrl });
        return;
      }
      this.document.location.assign(paymentUrl);
    } catch (e) {
      this.error.set(REGISTRATION_ERROR_MESSAGES[e instanceof RegistrationError ? e.code : 'UNKNOWN']);
      this.busy.set(false);
    }
  }

  private readId(): string | null {
    const id = inject(ActivatedRoute).snapshot.queryParamMap.get('reserva') ?? '';
    return /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id) ? id : null;
  }
}
