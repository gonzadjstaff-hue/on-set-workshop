import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { WORKSHOP } from '../../../core/workshop.config';
import { SalesService } from '../../../core/sales.service';
import { formatARS } from '../../../shared/format';
import { CtaButton } from '../../../shared/cta-button';
import { Countdown } from '../../../shared/countdown';

@Component({
  selector: 'app-offer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CtaButton, Countdown],
  template: `
    <section class="section section--ink" id="reservar">
      <div class="container offer">
        <div>
          <span class="eyebrow">Tu lugar</span>
          <h2>Reservá con precio de preventa.</h2>
          <ul class="offer__list">
            @for (i of includes; track i) {
              <li>{{ i }}</li>
            }
          </ul>
        </div>
        <div class="offer__box">
          @if (s.sales(); as state) {
            @if (state.status === 'open') {
              <span class="badge">{{ state.tier.label }}</span>
              <p class="offer__price">{{ fmt(state.tier.price) }}</p>
              @if (s.saving() > 0) {
                <p class="micro">
                  Precio regular {{ fmt(s.regularTier.price) }} · ahorrás {{ fmt(s.saving()) }}
                </p>
              }
              @if (state.tier.endsAt) {
                <app-countdown />
              }
              <p class="offer__seats">
                @if (state.tier.id === 'presale') {
                  Quedan <strong>{{ state.seatsLeftInTier }}</strong> de {{ presaleSeats }} lugares con precio de preventa.
                } @else {
                  Quedan <strong>{{ state.seatsLeftTotal }}</strong> de {{ w.totalSeats }} lugares.
                }
              </p>
            } @else {
              <span class="badge">Agotado</span>
              <p class="offer__price">Cupos agotados</p>
            }
          }
          <app-cta label="Quiero mi lugar" [block]="true" />
          <p class="micro">Mercado Pago (pago directo) o transferencia con comprobante.</p>
        </div>
      </div>
    </section>
  `,
  styles: `
    .offer { display: grid; gap: 2.5rem; align-items: center; }
    .offer__list { display: grid; gap: 0.6rem; margin-top: 1.5rem; }
    .offer__list li { padding-left: 1.5rem; position: relative; }
    .offer__list li::before { content: ''; position: absolute; left: 0; top: 0.6em; width: 0.65rem; height: 0.65rem; background: var(--cream); }
    .offer__box { display: flex; flex-direction: column; align-items: flex-start; gap: 1.1rem; padding: 2rem; border: 2px solid var(--cream); border-radius: var(--radius); }
    .offer__price { margin: 0; font-family: var(--font-display); font-size: clamp(2.6rem, 6vw, 3.8rem); line-height: 1; }
    .offer__seats { margin: 0; }
    @media (min-width: 900px) { .offer { grid-template-columns: 1fr 1fr; gap: 4rem; } }
  `,
})
export class Offer {
  protected readonly w = WORKSHOP;
  protected readonly s = inject(SalesService);
  protected readonly fmt = formatARS;
  protected readonly presaleSeats = WORKSHOP.tiers[0].seats;
  protected readonly includes = [
    'Zoom introductorio y dos jornadas presenciales',
    'Producción de moda en exteriores y en estudio',
    'Fotografías propias para tu porfolio',
    'Video previo sobre manejo manual y triángulo de exposición',
    'Certificado de participación',
    'Almuerzo previsto en la jornada de estudio',
  ];
}
