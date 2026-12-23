import { ConflictException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, desc, eq, gt, inArray, or } from 'drizzle-orm';
import type { Env } from '../config/env.js';
import type { Database } from '../db/database.js';
import { events, registrations, ticketTiers } from '../db/schema.js';
import { MercadoPagoService } from '../mercadopago/mercadopago.service.js';
import { resolveSales } from '../events/pricing.js';
import { countHeldSeats } from '../events/seats.js';
import { EventsService } from '../events/events.service.js';
import type { CreateRegistrationInput } from './registrations.schema.js';

export interface RegistrationCreated {
  registrationId: string;
  status: 'pending_payment';
  method: 'mercadopago';
  /** Pesos argentinos. Lo fija el servidor según el tramo vigente. */
  amount: number;
  tier: string;
  holdExpiresAt: string;
  paymentUrl: string | null;
}

@Injectable()
export class RegistrationsService {
  constructor(
    @InjectDrizzle() private readonly db: Database,
    private readonly eventsService: EventsService,
    private readonly config: ConfigService<Env, true>,
    private readonly mercadoPago: MercadoPagoService,
  ) {}

  private holdUntil(now: Date): Date {
    return new Date(now.getTime() + this.config.get('MERCADOPAGO_HOLD_MINUTES', { infer: true }) * 60_000);
  }

  /**
   * Reserva un lugar. Todo ocurre en una transacción que bloquea la fila de la edición,
   * así dos reservas simultáneas nunca se llevan el mismo último lugar y el precio
   * lo decide siempre el servidor.
   */
  async create(input: CreateRegistrationInput): Promise<RegistrationCreated> {
    const now = new Date();
    const { acceptTerms: _terms, method, ...buyer } = input;

    const row = await this.db.transaction(async (tx) => {
      const open = await this.eventsService.findOpenEvent(tx);
      // Bloqueo: serializa las reservas de esta edición.
      const [event] = await tx.select().from(events).where(eq(events.id, open.id)).for('update');
      const tiers = await this.eventsService.tiersOf(event.id, tx);

      const [existing] = await tx
        .select()
        .from(registrations)
        .where(
          and(
            eq(registrations.eventId, event.id),
            eq(registrations.email, buyer.email),
            or(
              inArray(registrations.status, ['paid', 'receipt_submitted']),
              and(eq(registrations.status, 'pending_payment'), gt(registrations.holdExpiresAt, now)),
            ),
          ),
        )
        .orderBy(desc(registrations.createdAt))
        .limit(1);

      if (existing && existing.status !== 'pending_payment') {
        throw new ConflictException({
          code: 'ALREADY_REGISTERED',
          message: 'Ya hay una reserva con este email.',
        });
      }

      if (existing) {
        // Reintento de la misma persona: se conserva su tramo y se renueva la reserva.
        const tier = tiers.find((t) => t.id === existing.tierId);
        const price = tier?.price ?? existing.price;
        const [updated] = await tx
          .update(registrations)
          .set({ ...buyer, method, price, holdExpiresAt: this.holdUntil(now) })
          .where(eq(registrations.id, existing.id))
          .returning();
        return { row: updated, tierCode: tier?.code ?? '' };
      }

      const held = await countHeldSeats(tx, event.id, now);
      const sales = resolveSales(tiers, event.totalSeats, held, now);
      if (sales.status === 'sold-out') {
        throw new ConflictException({ code: 'SOLD_OUT', message: 'Los cupos están agotados.' });
      }

      const [created] = await tx
        .insert(registrations)
        .values({
          ...buyer,
          eventId: event.id,
          tierId: sales.tier.id,
          method,
          price: sales.tier.price,
          acceptedTermsAt: now,
          holdExpiresAt: this.holdUntil(now),
        })
        .returning();
      return { row: created, tierCode: sales.tier.code };
    });

    let paymentUrl: string | null = null;
    if (this.mercadoPago.enabled) {
      // Pago automático: Mercado Pago avisa por webhook y la reserva se confirma sola.
      const [info] = await this.db
        .select({ eventName: events.name, tierLabel: ticketTiers.label })
        .from(ticketTiers)
        .innerJoin(events, eq(events.id, ticketTiers.eventId))
        .where(eq(ticketTiers.id, row.row.tierId));
      paymentUrl = await this.mercadoPago.createCheckout(row.row, info?.eventName ?? 'ON SET', info?.tierLabel ?? '');
    } else {
      // Sin Access Token: link de pago fijo y confirmación manual en el panel.
      paymentUrl = this.config.get('MERCADOPAGO_PAYMENT_URL', { infer: true }) || null;
    }
    return {
      registrationId: row.row.id,
      status: 'pending_payment',
      method: 'mercadopago',
      amount: row.row.price,
      tier: row.tierCode,
      holdExpiresAt: row.row.holdExpiresAt.toISOString(),
      paymentUrl,
    };
  }
}
