import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { AnalyticsService } from '../../core/analytics.service';
import { PaymentReferenceService } from '../../core/payment-reference.service';
import { Brand } from '../../shared/brand';

type Estado = 'ok' | 'pendiente' | 'error';

const MENSAJES: Record<Estado, { titulo: string; lineas: string[] }> = {
  ok: {
    titulo: '¡Recibimos tu pago!',
    lineas: [
      'Estamos confirmando tu lugar. En unos minutos te llega un mail de confirmación a la casilla que usaste al reservar.',
      'Si en 15 minutos no lo ves, revisá la carpeta de spam o escribinos.',
    ],
  },
  pendiente: {
    titulo: 'Tu pago está pendiente',
    lineas: [
      'Mercado Pago todavía está procesando el pago. Apenas se acredite te enviamos el mail de confirmación.',
      'Tu lugar queda reservado mientras tanto, pero por un tiempo limitado.',
    ],
  },
  error: {
    titulo: 'No se pudo completar el pago',
    lineas: [
      'No se hizo ningún cobro. Podés intentarlo de nuevo con el mismo mail: tu reserva se mantiene un rato.',
      'Si el problema sigue, probá con otro medio de pago o escribinos.',
    ],
  },
};

@Component({
  selector: 'app-payment-result',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, Brand],
  template: `
    <div class="section section--cream">
      <div class="container pay">
        <a routerLink="/"><app-brand /></a>
        <h1>{{ msg().titulo }}</h1>
        @for (l of msg().lineas; track l) {
          <p class="lead">{{ l }}</p>
        }
        @if (operacion(); as numero) {
          <p>Número de operación de Mercado Pago: <strong>{{ numero }}</strong></p>
        }
        <div class="pay__actions">
          @if (estado() === 'error') {
            <a class="btn" routerLink="/" fragment="reservar">Volver a intentar</a>
          }
          <a class="btn btn--ghost" routerLink="/">Volver al inicio</a>
        </div>
      </div>
    </div>
  `,
  styles: `
    .pay { display: grid; gap: 1.25rem; justify-items: start; max-width: 40rem; }
    .pay h1 { margin: 1rem 0 0; }
    .pay p { margin: 0; }
    .pay__actions { display: flex; flex-wrap: wrap; gap: 0.75rem; margin-top: 0.5rem; }
  `,
})
export class PaymentResult {
  protected readonly estado = toSignal(
    inject(ActivatedRoute).queryParamMap.pipe(
      map((q): Estado => {
        const e = q.get('estado');
        return e === 'ok' || e === 'pendiente' ? e : 'error';
      }),
    ),
    { initialValue: 'error' as Estado },
  );
  protected readonly operacion = inject(PaymentReferenceService).number;
  protected readonly msg = computed(() => MENSAJES[this.estado()]);

  constructor() {
    inject(AnalyticsService).track(`pago_${this.estado()}`);
  }
}
