import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { sql } from 'drizzle-orm';
import type { Database } from '../db/database.js';
import { leads } from '../db/schema.js';
import { EventsService } from '../events/events.service.js';
import type { CreateLeadInput } from './leads.schema.js';

@Injectable()
export class LeadsService {
  constructor(
    @InjectDrizzle() private readonly db: Database,
    private readonly events: EventsService,
  ) {}

  /** Guarda o actualiza el contacto (una fila por email y edición). */
  async capture(input: CreateLeadInput): Promise<void> {
    const event = await this.events.findOpenEvent();
    await this.db
      .insert(leads)
      .values({ eventId: event.id, ...input })
      .onConflictDoUpdate({
        target: [leads.eventId, leads.email],
        set: {
          firstName: input.firstName,
          lastName: input.lastName,
          phone: input.phone,
          acceptMarketing: input.acceptMarketing,
          updatedAt: sql`now()`,
        },
      });
  }
}
