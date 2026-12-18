import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { PHOTOS, WORKSHOP } from '../../../core/workshop.config';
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

            <div class="hero__seats">
              @if (isPresale()) {
                <p class="hero__presale">{{ presaleSeats }} lugares valor preventa.</p>
              }
              <p class="hero__total">{{ w.totalSeats }} lugares en total.</p>
            </div>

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
              <p class="micro">Pagás con Mercado Pago o transferencia</p>
            </div>
          </div>
          @if (photos.length) {
            <div class="hero__photos" [class.hero__photos--two]="photos.length < 3">
              @for (p of photos; track p.src) {
                <img [src]="p.src" [alt]="p.alt" loading="eager" />
              }
            </div>
          }
        </div>
      </div>
    </header>
  `,
  styles: `
    .hero__grid { display: grid; gap: 2.5rem; margin-top: 2.5rem; align-items: center; }
    .hero__copy { display: flex; flex-direction: column; align-items: flex-start; gap: 1.1rem; }
    .hero__kicker { margin-top: 0.2rem; }
    .hero__price { margin: 0; font-size: 1.15rem; }
    .hero__seats { display: grid; gap: 0.2rem; }
    .hero__seats p { margin: 0; }
    .hero__presale { font-family: var(--font-display); font-size: clamp(1.6rem, 4vw, 2.3rem); line-height: 1.05; color: var(--red); }
    .hero__total { font-weight: 600; font-size: 1.05rem; }
    .hero__photos { display: grid; grid-template-columns: repeat(3, 1fr); gap: 0.75rem; align-items: start; }
    .hero__photos--two { grid-template-columns: repeat(2, 1fr); }
    .hero__photos img { width: 100%; aspect-ratio: 3 / 4; object-fit: cover; border-radius: var(--radius); }
    .hero__photos img:nth-child(2) { margin-top: 2rem; }
    .cta-row { margin-top: 0.5rem; }
    @media (min-width: 900px) { .hero__grid:has(.hero__photos) { grid-template-columns: 1fr 1fr; gap: 3rem; } }
  `,
})
export class Hero {
  protected readonly w = WORKSHOP;
  protected readonly s = inject(SalesService);
  protected readonly fmt = formatARS;
  protected readonly photos = PHOTOS.hero;
  protected readonly presaleSeats = WORKSHOP.tiers[0].seats;
  protected readonly isPresale = computed(() => {
    const st = this.s.sales();
    return st.status === 'open' && st.tier.id === 'presale';
  });
}
