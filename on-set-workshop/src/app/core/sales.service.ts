import { DestroyRef, Injectable, afterNextRender, computed, inject, signal } from '@angular/core';
import { WorkshopRepository } from '../domain/workshop.repository';
import { resolveSales } from '../domain/pricing';
import { WORKSHOP } from './workshop.config';

/** Estado de venta compartido: tramo vigente, precio, lugares y reloj. */
@Injectable({ providedIn: 'root' })
export class SalesService {
  private readonly repository = inject(WorkshopRepository);

  /** Arranca en la apertura de ventas para que servidor y cliente rendericen igual. */
  readonly now = signal(new Date(WORKSHOP.salesOpensAt));
  readonly soldSeats = signal(0);

  readonly sales = computed(() =>
    resolveSales(WORKSHOP.tiers, WORKSHOP.totalSeats, this.soldSeats(), this.now()),
  );

  readonly regularTier = WORKSHOP.tiers[WORKSHOP.tiers.length - 1];
  readonly saving = computed(() => {
    const s = this.sales();
    return s.status === 'open' ? Math.max(0, this.regularTier.price - s.tier.price) : 0;
  });

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      this.now.set(new Date());
      const id = setInterval(() => this.now.set(new Date()), 1000);
      destroyRef.onDestroy(() => clearInterval(id));
      this.repository.getAvailability().then((a) => this.soldSeats.set(a.soldSeats));
    });
  }
}
