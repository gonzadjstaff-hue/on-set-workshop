import { Injectable, inject, signal } from '@angular/core';
import { AnalyticsService } from '../../core/analytics.service';

@Injectable({ providedIn: 'root' })
export class CheckoutService {
  private readonly analytics = inject(AnalyticsService);
  readonly isOpen = signal(false);

  open(): void {
    this.isOpen.set(true);
    this.analytics.track('abrir_formulario');
  }

  close(): void {
    this.isOpen.set(false);
  }
}
