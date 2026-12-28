import { Injectable, Logger, type OnApplicationBootstrap, type OnApplicationShutdown } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, eq, gt, isNull, lt, ne } from 'drizzle-orm';
import type { Database } from '../db/database.js';
import { events, registrations, ticketTiers, type RegistrationRow } from '../db/schema.js';
import { resolveSales } from '../events/pricing.js';
import { countHeldSeats } from '../events/seats.js';
import { MailService } from '../mail/mail.service.js';
import { paymentHelpMail } from '../mail/mail.templates.js';
import { MercadoPagoService } from '../mercadopago/mercadopago.service.js';

const CHECK_EVERY_MS = 10 * 60_000;
/** Cuánto se espera desde que vence la reserva sin pago. */
const DELAY_MS = 60 * 60_000;
/** A reservas más viejas que esto ya no se les escribe. */
const WINDOW_MS = 48 * 3_600_000;

/** Ofrece ayuda, una sola vez, a quien completó el formulario y no llegó a pagar. */
@Injectable()
export class PaymentReminderService implements OnApplicationBootstrap, OnApplicationShutdown {
  private readonly logger = new Logger(PaymentReminderService.name);
  private timers: NodeJS.Timeout[] = [];
  private running = false;

  constructor(
    @InjectDrizzle() private readonly db: Database,
    private readonly mail: MailService,
    private readonly mercadoPago: MercadoPagoService,
  ) {}

  onApplicationBootstrap(): void {
    if (!this.mercadoPago.enabled) return;
    const run = () => void this.run().catch((err) => this.logger.error(`No se pudieron revisar los pagos incompletos: ${(err as Error).message}`));
    this.timers = [setTimeout(run, 60_000), setInterval(run, CHECK_EVERY_MS)];
  }

  onApplicationShutdown(): void {
    for (const t of this.timers) clearTimeout(t);
  }

  async run(): Promise<void> {
    if (this.running) return;
    this.running = true;
    try {
      const now = Date.now();
      const rows = await this.db
        .select()
        .from(registrations)
        .where(
          and(
            eq(registrations.status, 'pending_payment'),
            isNull(registrations.paymentReminderSentAt),
            lt(registrations.holdExpiresAt, new Date(now - DELAY_MS)),
            gt(registrations.createdAt, new Date(now - WINDOW_MS)),
          ),
        );
      for (const row of rows) {
        try {
          await this.remind(row);
        } catch (err) {
          this.logger.error(`No se pudo revisar la reserva ${row.id}: ${(err as Error).message}`);
        }
      }
    } finally {
      this.running = false;
    }
  }

  private async remind(row: RegistrationRow): Promise<void> {
    const others = await this.db
      .select()
      .from(registrations)
      .where(and(eq(registrations.eventId, row.eventId), eq(registrations.email, row.email), ne(registrations.id, row.id)));
    // Ya pagó, ya se le escribió, o hay un intento posterior que se evalúa por su cuenta.
    const handled = others.some(
      (o) =>
        o.status === 'paid' ||
        o.status === 'receipt_submitted' ||
        o.paymentReminderSentAt !== null ||
        (o.status === 'pending_payment' && o.createdAt > row.createdAt),
    );
    if (handled) return;

    const [event] = await this.db.select().from(events).where(eq(events.id, row.eventId));
    if (event?.status !== 'open') return;
    const now = new Date();
    const tiers = await this.db.select().from(ticketTiers).where(eq(ticketTiers.eventId, event.id)).orderBy(ticketTiers.position);
    if (resolveSales(tiers, event.totalSeats, await countHeldSeats(this.db, event.id, now), now).status === 'sold-out') return;

    if (await this.mercadoPago.hasLivePayment(row.id)) return;

    // Se marca antes de enviar: aunque haya dos procesos, sale un solo mail.
    const [claimed] = await this.db
      .update(registrations)
      .set({ paymentReminderSentAt: now })
      .where(
        and(
          eq(registrations.id, row.id),
          eq(registrations.status, 'pending_payment'),
          isNull(registrations.paymentReminderSentAt),
        ),
      )
      .returning({ id: registrations.id });
    if (!claimed) return;
    if (await this.mail.send(paymentHelpMail(row))) return;
    await this.db.update(registrations).set({ paymentReminderSentAt: null }).where(eq(registrations.id, row.id));
  }
}
