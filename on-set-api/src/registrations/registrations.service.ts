import { BadGatewayException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, desc, eq, gt, inArray, ne, or } from 'drizzle-orm';
import type { Env } from '../config/env.js';
import type { Database } from '../db/database.js';
import { events, registrations, ticketTiers, type RegistrationRow } from '../db/schema.js';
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

export interface RegistrationResumed {
  amount: number;
  /** true si ya no rige el precio con el que había reservado. */
  priceChanged: boolean;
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

    const paymentUrl = await this.paymentUrlFor(row.row);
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

  /**
   * Retoma una reserva sin pagar con los datos ya cargados: vuelve a reservar el lugar y genera un pago nuevo.
   * Si el lugar se había liberado, vale el precio vigente.
   */
  async resume(id: string): Promise<RegistrationResumed> {
    if (this.mercadoPago.enabled && (await this.paymentInProgress(id))) {
      throw new ConflictException({ code: 'PAYMENT_IN_PROGRESS', message: 'Ya hay un pago en proceso para esta reserva.' });
    }
    const now = new Date();
    const { row, priceChanged } = await this.db.transaction(async (tx) => {
      const open = await this.eventsService.findOpenEvent(tx);
      const [event] = await tx.select().from(events).where(eq(events.id, open.id)).for('update');
      const [current] = await tx
        .select()
        .from(registrations)
        .where(and(eq(registrations.id, id), eq(registrations.eventId, event.id)))
        .for('update');
      if (!current || current.status === 'cancelled') {
        throw new NotFoundException({ code: 'RESERVATION_CLOSED', message: 'La reserva ya no está disponible.' });
      }

      const [taken] = await tx
        .select({ id: registrations.id })
        .from(registrations)
        .where(
          and(
            eq(registrations.eventId, event.id),
            eq(registrations.email, current.email),
            or(
              inArray(registrations.status, ['paid', 'receipt_submitted']),
              // Otro intento de la misma persona que todavía tiene su lugar reservado.
              and(
                eq(registrations.status, 'pending_payment'),
                gt(registrations.holdExpiresAt, now),
                ne(registrations.id, current.id),
              ),
            ),
          ),
        )
        .limit(1);
      if (taken) throw new ConflictException({ code: 'ALREADY_REGISTERED', message: 'Ya hay una reserva con este email.' });

      let { tierId, price } = current;
      if (current.holdExpiresAt <= now) {
        const tiers = await this.eventsService.tiersOf(event.id, tx);
        const sales = resolveSales(tiers, event.totalSeats, await countHeldSeats(tx, event.id, now), now);
        if (sales.status === 'sold-out') {
          throw new ConflictException({ code: 'SOLD_OUT', message: 'Los cupos están agotados.' });
        }
        tierId = sales.tier.id;
        price = sales.tier.price;
      }
      const [updated] = await tx
        .update(registrations)
        .set({ tierId, price, holdExpiresAt: this.holdUntil(now) })
        .where(eq(registrations.id, current.id))
        .returning();
      return { row: updated, priceChanged: price !== current.price };
    });
    return { amount: row.price, priceChanged, paymentUrl: await this.paymentUrlFor(row) };
  }

  private async paymentInProgress(id: string): Promise<boolean> {
    try {
      return await this.mercadoPago.hasLivePayment(id);
    } catch {
      throw new BadGatewayException('No pudimos consultar el pago. Probá de nuevo en un momento.');
    }
  }

  private async paymentUrlFor(row: RegistrationRow): Promise<string | null> {
    // Sin Access Token: link de pago fijo y confirmación manual en el panel.
    if (!this.mercadoPago.enabled) return this.config.get('MERCADOPAGO_PAYMENT_URL', { infer: true }) || null;
    // Pago automático: Mercado Pago avisa por webhook y la reserva se confirma sola.
    const [info] = await this.db
      .select({ eventName: events.name, tierLabel: ticketTiers.label })
      .from(ticketTiers)
      .innerJoin(events, eq(events.id, ticketTiers.eventId))
      .where(eq(ticketTiers.id, row.tierId));
    return this.mercadoPago.createCheckout(row, info?.eventName ?? 'ON SET', info?.tierLabel ?? '');
  }
}
