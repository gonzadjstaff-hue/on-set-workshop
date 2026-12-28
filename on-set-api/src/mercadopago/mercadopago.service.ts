import { BadGatewayException, Injectable, Logger, type OnApplicationBootstrap, type OnApplicationShutdown } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, count, eq, gt, inArray } from 'drizzle-orm';
import type { Env } from '../config/env.js';
import type { Database } from '../db/database.js';
import { events, registrations, type RegistrationRow } from '../db/schema.js';
import { MailService } from '../mail/mail.service.js';
import { adminNoticeMail } from '../mail/mail.templates.js';

const API = 'https://api.mercadopago.com';

export interface MpPayment {
  id: number | string;
  status: string;
  external_reference: string | null;
  transaction_amount: number;
  currency_id: string;
}

export type PaymentOutcome =
  | 'confirmed'
  | 'already-confirmed'
  | 'not-approved'
  | 'unknown-registration'
  | 'needs-attention';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Cada cuánto se le pregunta a Mercado Pago por las reservas sin confirmar. */
const RECONCILE_EVERY_MS = 30_000;
/** Pasado este tiempo desde que venció la reserva, ya no se consulta. */
const RECONCILE_WINDOW_MS = 48 * 3_600_000;

@Injectable()
export class MercadoPagoService implements OnApplicationBootstrap, OnApplicationShutdown {
  private readonly logger = new Logger(MercadoPagoService.name);

  constructor(
    @InjectDrizzle() private readonly db: Database,
    private readonly config: ConfigService<Env, true>,
    private readonly mail: MailService,
  ) {}

  private timers: NodeJS.Timeout[] = [];
  private reconciling = false;
  /** Pagos aprobados que ya se procesaron: evita repetir el aviso a la organización en cada vuelta. */
  private readonly handled = new Set<string>();

  onApplicationBootstrap(): void {
    if (!this.enabled) return;
    const run = () => void this.reconcile().catch((err) => this.logger.error(`No se pudo revisar los pagos: ${(err as Error).message}`));
    this.timers = [setTimeout(run, 5_000), setInterval(run, RECONCILE_EVERY_MS)];
  }

  onApplicationShutdown(): void {
    for (const t of this.timers) clearTimeout(t);
  }

  /**
   * Respaldo del webhook: busca en Mercado Pago los pagos de las reservas que siguen pendientes.
   * Así una reserva pagada se confirma aunque el aviso no llegue o se rechace.
   */
  async reconcile(): Promise<void> {
    if (this.reconciling) return;
    this.reconciling = true;
    try {
      const pending = await this.db
        .select({ id: registrations.id })
        .from(registrations)
        .where(
          and(
            eq(registrations.status, 'pending_payment'),
            eq(registrations.method, 'mercadopago'),
            gt(registrations.holdExpiresAt, new Date(Date.now() - RECONCILE_WINDOW_MS)),
          ),
        );
      for (const { id } of pending) {
        try {
          for (const p of await this.searchPayments(id)) {
            const paymentId = String(p.id);
            if (p.status !== 'approved' || this.handled.has(paymentId)) continue;
            const outcome = await this.settle(paymentId);
            this.handled.add(paymentId);
            this.logger.log(`Pago ${paymentId} encontrado al revisar: ${outcome}`);
          }
        } catch (err) {
          this.logger.error(`No se pudo revisar la reserva ${id}: ${(err as Error).message}`);
        }
      }
    } finally {
      this.reconciling = false;
    }
  }

  private async searchPayments(registrationId: string): Promise<MpPayment[]> {
    const res = await fetch(`${API}/v1/payments/search?external_reference=${registrationId}`, {
      headers: { Authorization: `Bearer ${this.token}` },
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) throw new Error(`Mercado Pago respondió ${res.status}`);
    const { results = [] } = (await res.json()) as { results?: MpPayment[] };
    return results;
  }

  /** true si hay algún pago que no fue rechazado ni cancelado (aprobado, en proceso, devuelto…). */
  async hasLivePayment(registrationId: string): Promise<boolean> {
    return (await this.searchPayments(registrationId)).some((p) => !['rejected', 'cancelled'].includes(p.status));
  }

  /** true si hay Access Token: los pagos se crean por API y se confirman solos. */
  get enabled(): boolean {
    return Boolean(this.config.get('MERCADOPAGO_ACCESS_TOKEN', { infer: true }));
  }

  private get token(): string {
    return this.config.get('MERCADOPAGO_ACCESS_TOKEN', { infer: true });
  }

  private frontUrl(): string {
    const first = this.config
      .get('CORS_ORIGINS', { infer: true })
      .split(',')
      .map((o) => o.trim())
      .find(Boolean);
    return (first ?? 'http://localhost:4200').replace(/\/$/, '');
  }

  private apiUrl(): string {
    const url = this.config.get('API_PUBLIC_URL', { infer: true }) || this.config.get('RENDER_EXTERNAL_URL', { infer: true });
    return url.replace(/\/$/, '');
  }

  /** Crea el pago en Mercado Pago (Checkout Pro) y devuelve la dirección a la que hay que mandar a la persona. */
  async createCheckout(r: RegistrationRow, eventName: string, tierLabel: string): Promise<string> {
    const front = this.frontUrl();
    const api = this.apiUrl();
    const body = {
      items: [
        {
          id: r.id,
          title: `${eventName} · ${tierLabel}`,
          quantity: 1,
          unit_price: r.price,
          currency_id: 'ARS',
        },
      ],
      payer: { name: r.firstName, surname: r.lastName, email: r.email },
      external_reference: r.id,
      statement_descriptor: 'ON SET',
      // Efectivo (Rapipago, Pago Fácil, cajero): tardan días en acreditarse y no encajan con la reserva de lugar.
      payment_methods: { excluded_payment_types: [{ id: 'ticket' }, { id: 'atm' }] },
      // El pago vence cuando vence la reserva del lugar.
      expires: true,
      expiration_date_from: new Date().toISOString(),
      expiration_date_to: r.holdExpiresAt.toISOString(),
      back_urls: {
        success: `${front}/pago?estado=ok`,
        pending: `${front}/pago?estado=pendiente`,
        failure: `${front}/pago?estado=error`,
      },
      ...(front.startsWith('https://') ? { auto_return: 'approved' } : {}),
      ...(api.startsWith('https://') ? { notification_url: `${api}/api/webhooks/mercadopago` } : {}),
    };

    let res: Response;
    try {
      res = await fetch(`${API}/checkout/preferences`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${this.token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(10_000),
      });
    } catch (err) {
      this.logger.error(`No se pudo contactar a Mercado Pago: ${(err as Error).message}`);
      throw new BadGatewayException('No pudimos iniciar el pago. Probá de nuevo en un momento.');
    }
    if (!res.ok) {
      this.logger.error(`Mercado Pago respondió ${res.status} al crear el pago: ${await res.text().catch(() => '')}`);
      throw new BadGatewayException('No pudimos iniciar el pago. Probá de nuevo en un momento.');
    }
    const data = (await res.json()) as { init_point?: string };
    if (!data.init_point) {
      throw new BadGatewayException('No pudimos iniciar el pago. Probá de nuevo en un momento.');
    }
    return data.init_point;
  }

  /** Consulta el pago directamente a Mercado Pago: es lo único en lo que se confía para confirmar. */
  async fetchPayment(paymentId: string): Promise<MpPayment> {
    const res = await fetch(`${API}/v1/payments/${encodeURIComponent(paymentId)}`, {
      headers: { Authorization: `Bearer ${this.token}` },
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) throw new Error(`Mercado Pago respondió ${res.status} al consultar el pago ${paymentId}`);
    return (await res.json()) as MpPayment;
  }

  /** Procesa el aviso de un pago. Es seguro llamarlo varias veces para el mismo pago. */
  async settle(paymentId: string): Promise<PaymentOutcome> {
    const payment = await this.fetchPayment(paymentId);
    const id = String(payment.id);
    const ref = payment.external_reference;

    if (!ref || !UUID.test(ref)) return 'unknown-registration';
    const [reg] = await this.db.select().from(registrations).where(eq(registrations.id, ref));
    if (!reg) return 'unknown-registration';

    if (payment.status !== 'approved') {
      // Devolución o contracargo de un pago que ya habíamos confirmado: lo resuelve una persona.
      if (['refunded', 'charged_back'].includes(payment.status) && reg.mpPaymentId === id) {
        await this.alert(`Pago ${payment.status === 'refunded' ? 'devuelto' : 'con contracargo'}: ${reg.firstName} ${reg.lastName}`, [
          'Mercado Pago informó que un pago ya confirmado fue devuelto o contestado. La reserva sigue marcada como pagada: revisala en el panel.',
        ], reg, id);
        return 'needs-attention';
      }
      return 'not-approved';
    }

    if (payment.currency_id !== 'ARS' || payment.transaction_amount !== reg.price) {
      await this.alert(`El monto pagado no coincide: ${reg.firstName} ${reg.lastName}`, [
        `Mercado Pago aprobó ${payment.transaction_amount} ${payment.currency_id} y la reserva era de ${reg.price} ARS. No se confirmó automáticamente.`,
      ], reg, id);
      return 'needs-attention';
    }

    const [row] = await this.db
      .update(registrations)
      .set({ status: 'paid', paidAt: new Date(), mpPaymentId: id })
      .where(and(eq(registrations.id, reg.id), inArray(registrations.status, ['pending_payment', 'receipt_submitted'])))
      .returning();

    if (!row) {
      if (reg.mpPaymentId === id) return 'already-confirmed';
      // Pagó pero la reserva ya estaba cancelada o ya pagada por otro medio.
      await this.alert(`Pago recibido sobre una reserva ${reg.status}: ${reg.firstName} ${reg.lastName}`, [
        `Mercado Pago aprobó un pago pero la reserva está en estado "${reg.status}". Revisá si hay que devolverlo.`,
      ], reg, id);
      return 'needs-attention';
    }

    const [event] = await this.db.select().from(events).where(eq(events.id, row.eventId));
    void this.mail.paymentConfirmed(row, event?.name ?? 'ON SET').catch(() => undefined);

    const [paid] = await this.db
      .select({ n: count() })
      .from(registrations)
      .where(and(eq(registrations.eventId, row.eventId), eq(registrations.status, 'paid')));
    if ((paid?.n ?? 0) > (event?.totalSeats ?? Infinity)) {
      await this.alert(`Cupo superado: ${row.firstName} ${row.lastName}`, [
        'Este pago se confirmó pero ya no quedaban lugares (tardó en pagar y el lugar se había liberado). Hay que devolverle el dinero o resolverlo con la persona.',
      ], row, id);
    }
    return 'confirmed';
  }

  private async alert(subject: string, paragraphs: string[], r: RegistrationRow, paymentId: string): Promise<void> {
    this.logger.warn(`${subject} (pago ${paymentId}, reserva ${r.id})`);
    const to = this.config.get('ADMIN_NOTIFY_EMAIL', { infer: true });
    if (!to) return;
    await this.mail
      .send(
        adminNoticeMail(to, subject, paragraphs, [
          { label: 'Mail', value: r.email },
          { label: 'Teléfono', value: r.phone },
          { label: 'Reserva', value: r.id },
          { label: 'Pago de Mercado Pago', value: paymentId },
        ]),
      )
      .catch(() => undefined);
  }
}
