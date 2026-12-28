import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { Injectable, PLATFORM_ID, inject } from '@angular/core';
import { MetaPixelService } from './meta-pixel.service';
import { GA_MEASUREMENT_ID, isTrackedPage } from './tracking.config';

const ALLOWED_PARAMS = /^(utm_[a-z_]+|gclid|gbraid|wbraid|gad_source|fbclid|estado)$/;

export type AnalyticsEvent =
  | 'abrir_formulario'
  | 'reserva_creada'
  | 'ir_a_mercado_pago'
  | 'pago_ok'
  | 'pago_pendiente'
  | 'pago_error';

type AnalyticsWindow = Window & { dataLayer?: unknown[] };

@Injectable({ providedIn: 'root' })
export class AnalyticsService {
  private readonly document = inject(DOCUMENT);
  private readonly pixel = inject(MetaPixelService);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private gtag: ((...args: unknown[]) => void) | null = null;

  start(): void {
    if (!this.isBrowser || this.gtag) return;
    const { href } = this.document.location;
    if (!isTrackedPage(this.document.location)) return;

    const win = this.document.defaultView as AnalyticsWindow;
    const cleanHref = this.cleanUrl(href);
    if (cleanHref !== href) win.history.replaceState(win.history.state, '', cleanHref);

    const dataLayer = (win.dataLayer ??= []);
    this.gtag = function () {
      dataLayer.push(arguments);
    };

    this.gtag('js', new Date());
    this.gtag('config', GA_MEASUREMENT_ID, {
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
    });

    const script = this.document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`;
    this.document.head.appendChild(script);

    this.pixel.start();
  }

  track(event: AnalyticsEvent, amount?: number): void {
    this.gtag?.('event', event);
    if (event === 'abrir_formulario') this.pixel.formOpened();
    if (event === 'reserva_creada') this.pixel.registered(amount);
    if (event === 'ir_a_mercado_pago') this.pixel.goingToPay();
    if (event === 'pago_ok') this.pixel.paid();
  }

  private cleanUrl(raw: string): string {
    const url = new URL(raw);
    for (const key of [...url.searchParams.keys()]) {
      if (!ALLOWED_PARAMS.test(key)) url.searchParams.delete(key);
    }
    return url.toString();
  }
}
