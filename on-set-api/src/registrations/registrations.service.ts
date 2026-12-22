import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, desc, eq, gt, inArray, or } from 'drizzle-orm';
import type { Env } from '../config/env.js';
import type { Database } from '../db/database.js';
import { events, registrations, ticketTiers, type RegistrationRow } from '../db/schema.js';
import { MailService } from '../mail/mail.service.js';
import { MercadoPagoService } from '../mercadopago/mercadopago.service.js';
import { receiptAlertMail, receiptReceivedMail } from '../mail/mail.templates.js';
import { priceFor, resolveSales } from '../events/pricing.js';
import { countHeldSeats } from '../events/seats.js';
import { EventsService } from '../events/events.service.js';
import { detectReceiptType, ReceiptStorage } from '../storage/receipt-storage.js';
import type { CreateRegistrationInput } from './registrations.schema.js';

/** Lo único que se usa del archivo que entrega multer (almacenamiento en memoria). */
export interface UploadedReceipt {
  buffer: Buffer;
}

export interface RegistrationCreated {
  registrationId: string;
  status: 'pending_payment';
  method: 'mercadopago' | 'transfer';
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
    private readonly storage: ReceiptStorage,
    private readonly config: ConfigService<Env, true>,
    private readonly mail: MailService,
    private readonly mercadoPago: MercadoPagoService,
  ) {}

  private holdUntil(method: CreateRegistrationInput['method'], now: Date): Date {
    const ms =
      method === 'transfer'
        ? this.config.get('TRANSFER_HOLD_HOURS', { infer: true }) * 3_600_000
        : this.config.get('MERCADOPAGO_HOLD_MINUTES', { infer: true }) * 60_000;
    return new Date(now.getTime() + ms);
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
        // Reintento de la misma persona (por ejemplo, cambió de medio de pago): se conserva
        // su tramo, se recalcula el precio según el medio y se renueva la reserva.
        const tier = tiers.find((t) => t.id === existing.tierId);
        const price = tier ? priceFor(tier.price, method) : existing.price;
        const [updated] = await tx
          .update(registrations)
          .set({ ...buyer, method, price, holdExpiresAt: this.holdUntil(method, now) })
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
          price: priceFor(sales.tier.price, method),
          acceptedTermsAt: now,
          holdExpiresAt: this.holdUntil(method, now),
        })
        .returning();
      return { row: created, tierCode: sales.tier.code };
    });

    let paymentUrl: string | null = null;
    if (row.row.method === 'mercadopago') {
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
    }
    return {
      registrationId: row.row.id,
      status: 'pending_payment',
      method: row.row.method,
      amount: row.row.price,
      tier: row.tierCode,
      holdExpiresAt: row.row.holdExpiresAt.toISOString(),
      paymentUrl,
    };
  }

  /** Adjunta el comprobante de una transferencia. La revisión es manual. */
  async attachReceipt(registrationId: string, file: UploadedReceipt | undefined) {
    if (!file) throw new BadRequestException('Falta el archivo del comprobante.');
    const detected = detectReceiptType(file.buffer);
    if (!detected) {
      throw new BadRequestException('El comprobante tiene que ser una imagen (JPG, PNG, WEBP) o un PDF.');
    }

    const [registration] = await this.db
      .select()
      .from(registrations)
      .where(eq(registrations.id, registrationId));
    if (!registration) throw new NotFoundException('Reserva no encontrada.');
    if (registration.method !== 'transfer') {
      throw new BadRequestException('Esta reserva no es por transferencia.');
    }
    if (registration.status === 'paid' || registration.status === 'cancelled') {
      throw new ConflictException({ code: 'NOT_PENDING', message: 'Esta reserva ya no admite comprobantes.' });
    }

    // El archivo se escribe fuera de cualquier transacción.
    const key = await this.storage.save(registrationId, file.buffer, detected.ext);

    // La base va primero: si no se puede registrar, se borra el archivo y el usuario ve el error.
    let updated: RegistrationRow | undefined;
    try {
      [updated] = await this.db
        .update(registrations)
        .set({ receiptKey: key, receiptSubmittedAt: new Date(), status: 'receipt_submitted' })
        .where(and(eq(registrations.id, registrationId), inArray(registrations.status, ['pending_payment', 'receipt_submitted'])))
        .returning();
    } catch (err) {
      await this.storage.remove(key);
      throw err;
    }
    if (!updated) {
      await this.storage.remove(key);
      throw new ConflictException({ code: 'NOT_PENDING', message: 'Esta reserva ya no admite comprobantes.' });
    }
    // Avisos en segundo plano: no demoran ni rompen la respuesta.
    void this.notifyReceipt(updated).catch(() => undefined);
    return { status: updated.status };
  }

  private async notifyReceipt(r: RegistrationRow): Promise<void> {
    const [event] = await this.db.select({ name: events.name }).from(events).where(eq(events.id, r.eventId));
    const eventName = event?.name ?? 'ON SET';
    await this.mail.send(receiptReceivedMail(r, eventName));
    const admin = this.config.get('ADMIN_NOTIFY_EMAIL', { infer: true });
    if (admin) await this.mail.send(receiptAlertMail(r, admin));
  }
}
