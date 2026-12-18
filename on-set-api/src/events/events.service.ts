import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { asc, desc, eq } from 'drizzle-orm';
import type { Database, Reader } from '../db/database.js';
import { events, ticketTiers, type EventRow, type TicketTierRow } from '../db/schema.js';
import { resolveSales } from './pricing.js';
import { countHeldSeats } from './seats.js';

export interface ActiveEvent {
  id: string;
  slug: string;
  name: string;
  modality: EventRow['modality'];
  city: string | null;
  totalSeats: number;
  tiers: { code: string; label: string; price: number; seats: number; endsAt: string | null }[];
  soldSeats: number;
  seatsLeft: number;
  /** Tramo vigente, o null si está agotado. */
  currentTier: { code: string; label: string; price: number; seatsLeftInTier: number } | null;
}

@Injectable()
export class EventsService {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  /** Edición abierta más reciente. Se usa `reader` para poder consultarla dentro de una transacción. */
  async findOpenEvent(reader: Reader = this.db): Promise<EventRow> {
    const [event] = await reader
      .select()
      .from(events)
      .where(eq(events.status, 'open'))
      .orderBy(desc(events.createdAt))
      .limit(1);
    if (!event) throw new NotFoundException('No hay una edición abierta.');
    return event;
  }

  tiersOf(eventId: string, reader: Reader = this.db): Promise<TicketTierRow[]> {
    return reader
      .select()
      .from(ticketTiers)
      .where(eq(ticketTiers.eventId, eventId))
      .orderBy(asc(ticketTiers.position));
  }

  async getActive(now = new Date()): Promise<ActiveEvent> {
    const event = await this.findOpenEvent();
    const tiers = await this.tiersOf(event.id);
    const soldSeats = await countHeldSeats(this.db, event.id, now);
    const sales = resolveSales(tiers, event.totalSeats, soldSeats, now);

    return {
      id: event.id,
      slug: event.slug,
      name: event.name,
      modality: event.modality,
      city: event.city,
      totalSeats: event.totalSeats,
      tiers: tiers.map((t) => ({
        code: t.code,
        label: t.label,
        price: t.price,
        seats: t.seats,
        endsAt: t.endsAt?.toISOString() ?? null,
      })),
      soldSeats,
      seatsLeft: sales.seatsLeftTotal,
      currentTier:
        sales.status === 'open'
          ? {
              code: sales.tier.code,
              label: sales.tier.label,
              price: sales.tier.price,
              seatsLeftInTier: sales.seatsLeftInTier,
            }
          : null,
    };
  }
}
