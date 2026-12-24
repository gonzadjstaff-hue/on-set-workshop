import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AnalyticsService } from './core/analytics.service';
import { PaymentReferenceService } from './core/payment-reference.service';
import { Checkout } from './features/checkout/checkout';
import { WhatsappButton } from './shared/whatsapp-button';

@Component({
  imports: [RouterOutlet, Checkout, WhatsappButton],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  constructor() {
    inject(PaymentReferenceService).capture();
    inject(AnalyticsService).start();
  }
}
