import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { Injectable, PLATFORM_ID, inject } from '@angular/core';

const MEASUREMENT_ID = 'G-9927WXXYLT';
const PUBLIC_HOSTS = ['on-set-workshop.web.app', 'on-set-workshop.firebaseapp.com'];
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
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private gtag: ((...args: unknown[]) => void) | null = null;

  start(): void {
    if (!this.isBrowser || this.gtag) return;
    const { hostname, pathname, href } = this.document.location;
    if (!PUBLIC_HOSTS.includes(hostname) || /^\/admin(\/|$)/.test(pathname)) return;

    const win = this.document.defaultView as AnalyticsWindow;
    const cleanHref = this.cleanUrl(href);
    if (cleanHref !== href) win.history.replaceState(win.history.state, '', cleanHref);

    const dataLayer = (win.dataLayer ??= []);
    this.gtag = function () {
      dataLayer.push(arguments);
    };

    this.gtag('js', new Date());
    this.gtag('config', MEASUREMENT_ID, {
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
    });

    const script = this.document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${MEASUREMENT_ID}`;
    this.document.head.appendChild(script);
  }

  track(event: AnalyticsEvent): void {
    this.gtag?.('event', event);
  }

  private cleanUrl(raw: string): string {
    const url = new URL(raw);
    for (const key of [...url.searchParams.keys()]) {
      if (!ALLOWED_PARAMS.test(key)) url.searchParams.delete(key);
    }
    return url.toString();
  }
}
