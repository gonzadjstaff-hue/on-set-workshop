import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { WORKSHOP } from '../../../core/workshop.config';
import { SalesService } from '../../../core/sales.service';
import { formatARS } from '../../../shared/format';
import { Brand } from '../../../shared/brand';
import { CtaButton } from '../../../shared/cta-button';
import { Countdown } from '../../../shared/countdown';

@Component({
  selector: 'app-hero',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Brand, CtaButton, Countdown],
  template: `
    <header class="section section--cream hero">
      <div class="container">
        <app-brand />
        <div class="hero__grid">
          <div class="hero__copy">
            <span class="badge">{{ w.hero.badge }}</span>
            <span class="eyebrow hero__kicker">{{ w.hero.kicker }} · {{ w.city }}</span>
            <h1>{{ w.hero.titleLead }} <span class="accent">{{ w.hero.titleAccent }}</span></h1>
            <p class="lead">{{ w.hero.subtitle }}</p>

            @if (s.sales(); as state) {
              @if (state.status === 'open') {
                <p class="hero__price">
                  <strong>{{ state.tier.label }} {{ fmt(state.tier.price) }}</strong>
                  @if (s.saving() > 0) {
                    <span class="muted"> · precio regular {{ fmt(s.regularTier.price) }}</span>
                  }
                </p>
                @if (state.tier.endsAt) {
                  <span class="eyebrow">La preventa termina en</span>
                  <app-countdown />
                }
              }
            }
            <div class="cta-row">
              <app-cta />
              <p class="micro">Pagás con Mercado Pago o transferencia · {{ w.totalSeats }} lugares en total</p>
            </div>
          </div>
          <div class="photo-ph hero__photo" role="img" aria-label="Foto del workshop (placeholder)">Foto ON SET</div>
        </div>
      </div>
    </header>
  `,
  styles: `
    .hero__grid { display: grid; gap: 2.5rem; margin-top: 2.5rem; align-items: center; }
    .hero__copy { display: flex; flex-direction: column; align-items: flex-start; gap: 1.1rem; }
    .hero__kicker { margin-top: 0.2rem; }
    .hero__price { margin: 0; font-size: 1.15rem; }
    .hero__photo { aspect-ratio: 4 / 5; }
    .cta-row { margin-top: 0.5rem; }
    @media (min-width: 900px) { .hero__grid { grid-template-columns: 1.15fr 0.85fr; gap: 4rem; } }
  `,
})
export class Hero {
  protected readonly w = WORKSHOP;
  protected readonly s = inject(SalesService);
  protected readonly fmt = formatARS;
}
