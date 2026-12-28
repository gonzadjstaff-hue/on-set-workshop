import { DOCUMENT } from '@angular/common';
import { Injectable, inject } from '@angular/core';
import { PaymentReferenceService } from './payment-reference.service';
import { META_PIXEL_ID, metaPixelEnabled } from './tracking.config';

const AMOUNT_KEY = 'onset_monto';
const PURCHASE_KEY = 'onset_compra_medida';
const CURRENCY = 'ARS';

type PixelFunction = ((...args: unknown[]) => void) & {
  callMethod?: (...args: unknown[]) => void;
  queue: unknown[];
  push: unknown;
  loaded: boolean;
  version: string;
};
type PixelWindow = Window & { fbq?: PixelFunction; _fbq?: PixelFunction };

@Injectable({ providedIn: 'root' })
export class MetaPixelService {
  private readonly document = inject(DOCUMENT);
  private readonly payment = inject(PaymentReferenceService);
  private fbq: PixelFunction | null = null;

  start(): void {
    if (this.fbq || !metaPixelEnabled()) return;
    const win = this.document.defaultView as PixelWindow;
    const fbq = function (...args: unknown[]) {
      if (fbq.callMethod) fbq.callMethod(...args);
      else fbq.queue.push(args);
    } as PixelFunction;
    fbq.queue = [];
    fbq.push = fbq;
    fbq.loaded = true;
    fbq.version = '2.0';
    win.fbq = fbq;
    win._fbq = fbq;
    this.fbq = fbq;

    fbq('set', 'autoConfig', false, META_PIXEL_ID);
    fbq('init', META_PIXEL_ID);
    fbq('track', 'PageView');

    const script = this.document.createElement('script');
    script.async = true;
    script.src = 'https://connect.facebook.net/en_US/fbevents.js';
    this.document.head.appendChild(script);
  }

  formOpened(): void {
    this.fbq?.('track', 'InitiateCheckout');
  }

  registered(amount?: number): void {
    if (!this.fbq) return;
    this.write(AMOUNT_KEY, amount ? String(amount) : null);
    this.fbq('track', 'Lead', this.money(amount));
  }

  goingToPay(): void {
    this.fbq?.('trackCustom', 'IrAMercadoPago');
  }

  paid(): void {
    const operation = this.payment.number();
    if (!this.fbq || !operation || this.read(PURCHASE_KEY) === operation) return;
    this.write(PURCHASE_KEY, operation);
    this.fbq('track', 'Purchase', this.money(Number(this.read(AMOUNT_KEY)) || undefined));
  }

  private money(value?: number): Record<string, unknown> {
    return value ? { value, currency: CURRENCY } : {};
  }

  private read(key: string): string | null {
    try {
      return this.document.defaultView?.sessionStorage.getItem(key) ?? null;
    } catch {
      return null;
    }
  }

  private write(key: string, value: string | null): void {
    try {
      const storage = this.document.defaultView?.sessionStorage;
      if (value) storage?.setItem(key, value);
      else storage?.removeItem(key);
    } catch {
      return;
    }
  }
}
