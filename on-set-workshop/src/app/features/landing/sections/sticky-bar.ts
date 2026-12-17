import { ChangeDetectionStrategy, Component, HostListener, inject, signal } from '@angular/core';
import { SalesService } from '../../../core/sales.service';
import { formatARS } from '../../../shared/format';
import { CtaButton } from '../../../shared/cta-button';
import { Countdown } from '../../../shared/countdown';

@Component({
  selector: 'app-sticky-bar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CtaButton, Countdown],
  template: `
    <div class="bar" [class.bar--on]="visible()" [attr.inert]="visible() ? null : ''">
      <div class="container bar__in">
        <div class="bar__info">
          @if (s.sales(); as state) {
            @if (state.status === 'open') {
              <strong>{{ state.tier.label }} {{ fmt(state.tier.price) }}</strong>
              <app-countdown [compact]="true" />
            }
          }
        </div>
        <app-cta label="Reservar mi lugar" />
      </div>
    </div>
  `,
  styles: `
    .bar { position: fixed; inset: auto 0 0; z-index: 20; height: var(--bar-h); display: flex; align-items: center; background: var(--ink); color: var(--white); transform: translateY(100%); transition: transform 0.25s; }
    .bar--on { transform: none; }
    .bar__in { display: flex; align-items: center; justify-content: space-between; gap: 1rem; }
    .bar__info { display: flex; flex-direction: column; gap: 0.1rem; font-size: 0.95rem; }
    .bar .btn { padding: 0.8rem 1.2rem; font-size: 0.85rem; }
    .bar .btn:hover { background: var(--white); border-color: var(--white); color: var(--ink); }
    @media (min-width: 700px) { .bar__info { flex-direction: row; align-items: center; gap: 1.2rem; } }
  `,
})
export class StickyBar {
  protected readonly s = inject(SalesService);
  protected readonly fmt = formatARS;
  protected readonly visible = signal(false);

  @HostListener('window:scroll')
  protected onScroll(): void {
    this.visible.set(window.scrollY > 520);
  }
}
