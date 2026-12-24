import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { Injectable, PLATFORM_ID, inject, signal } from '@angular/core';

const STORAGE_KEY = 'onset_operacion_mp';

@Injectable({ providedIn: 'root' })
export class PaymentReferenceService {
  private readonly document = inject(DOCUMENT);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly value = signal<string | null>(null);
  readonly number = this.value.asReadonly();

  capture(): void {
    if (!this.isBrowser) return;
    const { pathname, search } = this.document.location;
    if (!/^\/pago\/?$/.test(pathname)) return;

    const params = new URLSearchParams(search);
    const received = params.get('payment_id');
    if (received === null) {
      this.value.set(this.read());
      return;
    }
    const valid = /^\d{1,30}$/.test(received) ? received : null;
    this.value.set(valid);
    this.save(valid);
  }

  private read(): string | null {
    try {
      return this.document.defaultView?.sessionStorage.getItem(STORAGE_KEY) ?? null;
    } catch {
      return null;
    }
  }

  private save(value: string | null): void {
    try {
      const storage = this.document.defaultView?.sessionStorage;
      if (value) storage?.setItem(STORAGE_KEY, value);
      else storage?.removeItem(STORAGE_KEY);
    } catch {
      return;
    }
  }
}
