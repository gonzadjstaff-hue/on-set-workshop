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
        } @else if (error(); as e) {
          <p class="lead" role="alert">{{ e }}</p>
          @if (canRetry()) {
            <button type="button" class="btn" (click)="resume(id)">Probar de nuevo</button>
          }
        } @else {
          <p class="lead" role="status">Te estamos llevando a Mercado Pago. Puede demorar unos segundos…</p>
        }
        <a class="btn btn--ghost" routerLink="/">Volver al inicio</a>
      </div>
    </div>
  `,
  styles: `
    .pay { display: grid; gap: 1.25rem; justify-items: start; max-width: 40rem; }
    .pay h1 { margin: 1rem 0 0; }
    .pay p { margin: 0; }
  `,
})
export class ResumePayment {
  private readonly repository = inject(WorkshopRepository);
  private readonly document = inject(DOCUMENT);

  protected readonly fmt = formatARS;
  protected readonly id = this.readId();
  protected readonly error = signal<string | null>(null);
  protected readonly canRetry = signal(false);
  protected readonly newPrice = signal<{ amount: number; paymentUrl: string } | null>(null);

  constructor() {
    if (this.id) void this.resume(this.id);
  }

  protected async resume(id: string): Promise<void> {
    this.error.set(null);
    try {
      const { amount, priceChanged, paymentUrl } = await this.repository.resumeRegistration(id);
      if (!paymentUrl) throw new RegistrationError('UNKNOWN');
      if (priceChanged) {
        this.newPrice.set({ amount, paymentUrl });
        return;
      }
      // Reemplaza esta página en el historial: al volver atrás no se dispara el pago otra vez.
      this.document.location.replace(paymentUrl);
    } catch (e) {
      const code = e instanceof RegistrationError ? e.code : 'UNKNOWN';
      this.canRetry.set(code === 'UNKNOWN' || code === 'TOO_MANY_REQUESTS');
      this.error.set(REGISTRATION_ERROR_MESSAGES[code]);
    }
  }

  private readId(): string | null {
    const id = inject(ActivatedRoute).snapshot.queryParamMap.get('reserva') ?? '';
    return /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id) ? id : null;
  }
}
