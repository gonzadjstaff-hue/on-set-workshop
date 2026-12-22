import { ChangeDetectionStrategy, Component, DestroyRef, afterNextRender, computed, inject, signal } from '@angular/core';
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
    <header class="section section--ink hero">
      @if (photos.length) {
        <div class="hero__bg" aria-hidden="false">
          @for (p of photos; track p.src; let i = $index) {
            <img class="hero__slide" [class.hero__slide--on]="i === active()" [src]="p.src" [alt]="p.alt" [attr.loading]="i === 0 ? 'eager' : 'lazy'" [attr.fetchpriority]="i === 0 ? 'high' : null" />
          }
          <div class="hero__shade"></div>
        </div>
      }
      <div class="container hero__inner">
        <app-brand />
        <div class="hero__copy">
          <span class="badge">{{ w.hero.badge }}</span>
          <span class="eyebrow hero__kicker">{{ w.hero.kicker }} · {{ w.city }}</span>
          <h1>{{ w.hero.titleLead }} <span class="accent">{{ w.hero.titleAccent }}</span></h1>
          <p class="lead">{{ w.hero.subtitle }}</p>
        </div>
        @if (photos.length > 1) {
          <div class="hero__dots" aria-hidden="true">
            @for (p of photos; track p.src; let i = $index) {
              <span [class.on]="i === active()"></span>
            }
          </div>
        }
      </div>
    </header>

    <section class="section section--cream intro">
      <div class="container intro__inner">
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
    </section>
  `,
  styles: `
    .hero { position: relative; overflow: hidden; min-height: 100svh; display: flex; flex-direction: column; padding-block: 1.5rem; isolation: isolate; }
    .hero__bg { position: absolute; inset: 0; z-index: -1; background: var(--ink); }
    .hero__slide { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: center 25%; opacity: 0; transform: scale(1); transition: opacity 1.4s ease; }
    .hero__slide--on { opacity: 1; animation: heroZoom 9s ease-out forwards; }
    @keyframes heroZoom { from { transform: scale(1); } to { transform: scale(1.09); } }
    .hero__shade { position: absolute; inset: 0; background: linear-gradient(to top, rgba(23, 23, 23, 0.94) 0%, rgba(23, 23, 23, 0.75) 30%, rgba(23, 23, 23, 0.1) 58%, rgba(23, 23, 23, 0) 78%, rgba(23, 23, 23, 0.5) 100%); }
    @media (min-width: 900px) { .hero__shade { background: linear-gradient(90deg, rgba(23, 23, 23, 0.88) 0%, rgba(23, 23, 23, 0.6) 45%, rgba(23, 23, 23, 0.08) 80%), linear-gradient(to top, rgba(23, 23, 23, 0.7) 0%, transparent 40%); } }
    .hero__inner { position: relative; display: flex; flex-direction: column; gap: 1.5rem; flex: 1; }
    .hero__copy { margin-top: auto; display: flex; flex-direction: column; align-items: flex-start; gap: 1.1rem; max-width: 40rem; }
    .hero__copy h1 { text-shadow: 0 2px 24px rgba(0, 0, 0, 0.35); }
    .hero__kicker { margin-top: 0.2rem; text-shadow: 0 1px 10px rgba(0, 0, 0, 0.8); }
    .intro { min-height: 100svh; display: flex; align-items: center; }
    .intro__inner { display: flex; flex-direction: column; align-items: flex-start; gap: 1.4rem; }
    .hero__price { margin: 0; font-size: 1.15rem; }
    .hero__seats { display: grid; gap: 0.2rem; }
    .hero__seats p { margin: 0; }
    .hero__presale { font-family: var(--font-display); font-size: clamp(1.6rem, 4vw, 2.3rem); line-height: 1.05; }
    .hero__total { font-weight: 600; font-size: 1.05rem; }
    .hero__dots { display: flex; gap: 0.5rem; }
    .hero__dots span { width: 2rem; height: 3px; border-radius: 2px; background: rgba(255, 255, 255, 0.35); transition: background 0.4s; }
    .hero__dots span.on { background: var(--white); }
    .cta-row { margin-top: 0.5rem; }
    @media (prefers-reduced-motion: reduce) { .hero__slide--on { animation: none; } }
  `,
})
export class Hero {
  private readonly destroyRef = inject(DestroyRef);
  constructor() {
    afterNextRender(() => {
      if (this.photos.length < 2 || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const timer = setInterval(() => this.active.update((i) => (i + 1) % this.photos.length), 5500);
      this.destroyRef.onDestroy(() => clearInterval(timer));
    });
  }

  protected readonly w = WORKSHOP;
  protected readonly s = inject(SalesService);
  protected readonly fmt = formatARS;
  protected readonly photos = PHOTOS.hero;
  protected readonly active = signal(0);
  protected readonly presaleSeats = WORKSHOP.tiers[0].seats;
  protected readonly isPresale = computed(() => {
    const st = this.s.sales();
    return st.status === 'open' && st.tier.id === 'presale';
  });
}
