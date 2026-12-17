import { ChangeDetectionStrategy, Component } from '@angular/core';
import { WORKSHOP } from '../core/workshop.config';

@Component({
  selector: 'app-brand',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span class="brand__logo">ON SET<span class="brand__dot">.</span></span>
    <span class="brand__sig">{{ signature }}</span>
  `,
  styles: `
    :host { display: inline-flex; flex-direction: column; line-height: 1; }
    .brand__logo { font-family: var(--font-display); font-size: var(--brand-size, 1.8rem); letter-spacing: -0.01em; }
    .brand__dot { color: var(--red); }
    .brand__sig { margin-top: 0.3rem; font-size: 0.85rem; font-weight: 500; font-style: italic; }
  `,
})
export class Brand {
  protected readonly signature = WORKSHOP.brand.signature;
}
