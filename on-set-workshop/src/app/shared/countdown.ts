import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { SalesService } from '../core/sales.service';

/** Cuenta regresiva hasta el cierre del tramo vigente (si tiene fecha de cierre). */
@Component({
  selector: 'app-countdown',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (parts(); as p) {
      <div class="cd" [class.cd--compact]="compact()" role="timer" [attr.aria-label]="label()">
        @for (u of p; track u.unit) {
          <div class="cd__cell">
            <span class="cd__num">{{ u.value }}</span>
            <span class="cd__unit">{{ u.unit }}</span>
          </div>
        }
      </div>
    }
  `,
  styles: `
    .cd { display: flex; gap: 0.6rem; }
    .cd__cell { min-width: 4.4rem; padding: 0.7rem 0.5rem; text-align: center; border: 2px solid currentColor; border-radius: 8px; }
    .cd__num { display: block; font-family: var(--font-display); font-size: 2rem; line-height: 1; font-variant-numeric: tabular-nums; }
    .cd__unit { display: block; margin-top: 0.3rem; font-size: 0.68rem; font-weight: 600; letter-spacing: 0.14em; text-transform: uppercase; }
    .cd--compact { gap: 0.3rem; }
    .cd--compact .cd__cell { min-width: 0; padding: 0; border: 0; }
    .cd--compact .cd__num { font-size: 1.05rem; }
    .cd--compact .cd__unit { display: none; }
    .cd--compact .cd__cell + .cd__cell .cd__num::before { content: ':'; margin-right: 0.3rem; opacity: 0.6; }
  `,
})
export class Countdown {
  private readonly sales = inject(SalesService);
  readonly compact = input(false);

  protected readonly parts = computed(() => {
    const s = this.sales.sales();
    if (s.status !== 'open' || !s.tier.endsAt) return null;
    const total = Math.max(
      0,
      Math.floor((new Date(s.tier.endsAt).getTime() - this.sales.now().getTime()) / 1000),
    );
    const pad = (n: number) => String(n).padStart(2, '0');
    return [
      { value: pad(Math.floor(total / 86400)), unit: 'días' },
      { value: pad(Math.floor((total % 86400) / 3600)), unit: 'horas' },
      { value: pad(Math.floor((total % 3600) / 60)), unit: 'min' },
      { value: pad(total % 60), unit: 'seg' },
    ];
  });

  protected readonly label = computed(() => {
    const p = this.parts();
    return p ? `Tiempo restante: ${p.map((u) => u.value + ' ' + u.unit).join(' ')}` : '';
  });
}
