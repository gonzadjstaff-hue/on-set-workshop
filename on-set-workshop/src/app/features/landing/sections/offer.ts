import { Reveal } from '../../../shared/reveal';
import { ChangeDetectionStrategy, Component, ElementRef, afterNextRender, computed, inject, signal } from '@angular/core';
import { WORKSHOP } from '../../../core/workshop.config';
import { SalesService } from '../../../core/sales.service';
import { formatARS } from '../../../shared/format';
import { CtaButton } from '../../../shared/cta-button';
import { Countdown } from '../../../shared/countdown';

@Component({
  selector: 'app-offer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Reveal, CtaButton, Countdown],
  template: `
    <section class="section section--ink" id="reservar">
      <div class="container offer" appReveal>
        <div>
          <span class="eyebrow">Tu lugar</span>
          <h2>{{ isPresale() ? 'Reservá con precio de preventa.' : 'Reservá tu lugar.' }}</h2>
          <ul class="offer__list">
            @for (i of includes; track i) {
              <li>{{ i }}</li>
            }
          </ul>
        </div>
        <div class="offer__box" [class.play]="played()">
          @if (s.sales(); as state) {
            @if (state.status === 'open') {
              <span class="badge">{{ state.tier.label }}</span>
              @if (s.saving() > 0) {
                <div class="offer__reveal">
                  <span class="offer__old" aria-hidden="true">{{ fmt(s.regularTier.price) }}</span>
                  <span class="offer__price offer__new">{{ fmt(state.tier.price) }}</span>
                </div>
                <p class="offer__saving">Precio regular {{ fmt(s.regularTier.price) }}. Ahorrás {{ fmt(s.saving()) }}.</p>
              } @else {
                <p class="offer__price">{{ fmt(state.tier.price) }}</p>
              }
              @if (state.tier.endsAt) {
                <app-countdown />
              }
              <p class="offer__seats">
                @if (state.tier.id === 'presale') {
                  Quedan <strong>{{ state.seatsLeftInTier }}</strong>{{ state.seatsLeftInTier < presaleSeats ? ' de ' + presaleSeats : '' }} lugares con precio de preventa.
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
          <p class="micro">Pagás con Mercado Pago, con el medio que prefieras.</p>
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
    .offer__saving { margin: 0; font-size: clamp(1.15rem, 2.6vw, 1.45rem); font-weight: 700; line-height: 1.25; }

    /* Precio regular -> se tacha -> se revela el de preventa. */
    .offer__reveal { position: relative; display: grid; align-items: center; }
    .offer__reveal > * { grid-area: 1 / 1; }
    .offer__old {
      position: relative; justify-self: start;
      font-family: var(--font-display); font-size: clamp(2.6rem, 6vw, 3.8rem); line-height: 1;
      opacity: 1;
    }
    .offer__old::after {
      content: ''; position: absolute; left: -0.1em; right: -0.1em; top: 52%; height: 0.12em;
      background: var(--red); transform: scaleX(0); transform-origin: left;
    }
    .offer__new { opacity: 0; transform: translateY(0.4em); }
    .play .offer__old::after { animation: strike 0.5s 0.5s ease-out forwards; }
    .play .offer__old { animation: fade-old 0.4s 1.3s ease-in forwards; }
    .play .offer__new { animation: reveal 0.6s 1.4s ease-out forwards; }
    @keyframes strike { to { transform: scaleX(1); } }
    @keyframes fade-old { to { opacity: 0; } }
    @keyframes reveal { to { opacity: 1; transform: none; } }
    @media (prefers-reduced-motion: reduce) {
      .offer__old { opacity: 0; }
      .offer__new { opacity: 1; transform: none; }
      .play .offer__old, .play .offer__old::after, .play .offer__new { animation: none; }
    }
    @media (min-width: 900px) { .offer { grid-template-columns: 1fr 1fr; gap: 4rem; } }
  `,
})
export class Offer {
  protected readonly w = WORKSHOP;
  protected readonly s = inject(SalesService);
  protected readonly fmt = formatARS;
  protected readonly presaleSeats = WORKSHOP.tiers[0].seats;
  protected readonly isPresale = computed(() => {
    const st = this.s.sales();
    return st.status === 'open' && st.tier.id === 'presale';
  });
  /** Se activa al entrar la oferta en pantalla, para que la animación se vea. */
  protected readonly played = signal(false);

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef);
    afterNextRender(() => {
      if (typeof IntersectionObserver === 'undefined') {
        this.played.set(true);
        return;
      }
      const io = new IntersectionObserver(
        (entries) => {
          if (entries.some((e) => e.isIntersecting)) {
            this.played.set(true);
            io.disconnect();
          }
        },
        { threshold: 0.4 },
      );
      io.observe(host.nativeElement);
    });
  }
  protected readonly includes = [
    'Zoom introductorio y dos jornadas presenciales',
    'Producción de moda en exteriores y en estudio',
    'Fotografías propias para tu portfolio',
    'Video previo sobre manejo manual y triángulo de exposición',
    'Certificado de participación',
    'Coffee break con refrigerio en la jornada de estudio',
  ];
}
