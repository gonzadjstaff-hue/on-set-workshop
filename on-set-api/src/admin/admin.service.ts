import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, count, desc, eq, inArray } from 'drizzle-orm';
import type { Database } from '../db/database.js';
import { events, registrations } from '../db/schema.js';
import { MailService } from '../mail/mail.service.js';
import { paymentConfirmedMail } from '../mail/mail.templates.js';
import { ReceiptStorage } from '../storage/receipt-storage.js';

type Status = (typeof registrations.$inferSelect)['status'];

@Injectable()
export class AdminService {
  constructor(
    @InjectDrizzle() private readonly db: Database,
    private readonly storage: ReceiptStorage,
    private readonly mail: MailService,
  ) {}

  async list(status?: Status) {
    const rows = await this.db
      .select()
      .from(registrations)
      .where(status ? eq(registrations.status, status) : undefined)
      .orderBy(desc(registrations.createdAt));
    return rows.map((r) => ({
      id: r.id,
      status: r.status,
      method: r.method,
      price: r.price,
      firstName: r.firstName,
      lastName: r.lastName,
      email: r.email,
      phone: r.phone,
      age: r.age,
      city: r.city,
      experience: r.experience,
      camera: r.camera,
      dietary: r.dietary,
      hasReceipt: r.receiptKey !== null,
      receiptSubmittedAt: r.receiptSubmittedAt?.toISOString() ?? null,
      paidAt: r.paidAt?.toISOString() ?? null,
      holdExpiresAt: r.holdExpiresAt.toISOString(),
      createdAt: r.createdAt.toISOString(),
    }));
  }

  async receipt(id: string) {
    const [r] = await this.db
      .select({ key: registrations.receiptKey })
      .from(registrations)
      .where(eq(registrations.id, id));
    if (!r?.key) throw new NotFoundException('Esta reserva no tiene comprobante.');
    const file = await this.storage.read(r.key);
    if (!file) throw new NotFoundException('No se encontró el archivo del comprobante.');
    return file;
  }

  /** Marca la reserva como pagada y avisa al comprador. Responde si se superó el cupo. */
  async confirm(id: string) {
    const [row] = await this.db
      .update(registrations)
      .set({ status: 'paid', paidAt: new Date() })
      .where(and(eq(registrations.id, id), inArray(registrations.status, ['pending_payment', 'receipt_submitted'])))
      .returning();
    if (!row) throw await this.notUpdatable(id);

    const [event] = await this.db.select().from(events).where(eq(events.id, row.eventId));
    const [paid] = await this.db
      .select({ n: count() })
      .from(registrations)
      .where(and(eq(registrations.eventId, row.eventId), eq(registrations.status, 'paid')));
    // El mail no demora la respuesta ni la rompe.
    void this.mail.send(paymentConfirmedMail(row, event?.name ?? 'ON SET')).catch(() => undefined);
    return { status: row.status, overbooked: (paid?.n ?? 0) > (event?.totalSeats ?? Infinity) };
  }

  /** Cancela (comprobante inválido, desiste, etc.). Libera el lugar. No envía mail. */
  async cancel(id: string) {
    const [row] = await this.db
      .update(registrations)
      .set({ status: 'cancelled' })
      .where(and(eq(registrations.id, id), inArray(registrations.status, ['pending_payment', 'receipt_submitted'])))
      .returning({ status: registrations.status });
    if (!row) throw await this.notUpdatable(id);
    return { status: row.status };
  }

  private async notUpdatable(id: string) {
    const [r] = await this.db
      .select({ status: registrations.status })
      .from(registrations)
      .where(eq(registrations.id, id));
    if (!r) return new NotFoundException('Reserva no encontrada.');
    return new ConflictException({ code: 'NOT_PENDING', message: `La reserva ya está ${r.status}.` });
  }
}
