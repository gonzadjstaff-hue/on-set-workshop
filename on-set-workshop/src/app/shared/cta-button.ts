import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { SalesService } from '../core/sales.service';
import { CheckoutService } from '../features/checkout/checkout.service';

/** Botón de llamado a la acción. Todos los CTA de la página abren el mismo checkout. */
@Component({
  selector: 'app-cta',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button type="button" class="btn" [class.btn--block]="block()" [disabled]="soldOut()" (click)="checkout.open()">
      {{ soldOut() ? 'Cupos agotados' : label() }}
    </button>
  `,
  styles: `
    :host { display: inline-block; }
    :host(.block) { display: block; width: 100%; }
  `,
  host: { '[class.block]': 'block()' },
})
export class CtaButton {
  protected readonly checkout = inject(CheckoutService);
  private readonly sales = inject(SalesService);

  readonly label = input('Quiero mi lugar');
  readonly block = input(false);
  protected readonly soldOut = computed(() => this.sales.sales().status === 'sold-out');
}
