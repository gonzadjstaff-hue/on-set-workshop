import { drizzle } from 'drizzle-orm/node-postgres';
import { sql } from 'drizzle-orm';
import { events, ticketTiers } from './schema.js';

/** Crea la edición de marzo 2027 si no existe. Es idempotente. */
const db = drizzle(process.env.DATABASE_URL!, { casing: 'snake_case' });

const [event] = await db
  .insert(events)
  .values({
    slug: 'workshop-marzo-2027',
    name: 'ON SET · Workshop presencial de fotografía',
    modality: 'in_person',
    city: 'CABA',
    totalSeats: 12,
    status: 'open',
  })
  .onConflictDoUpdate({ target: events.slug, set: { status: 'open' } })
  .returning();

await db
  .insert(ticketTiers)
  .values([
    {
      eventId: event.id,
      code: 'presale',
      label: 'Preventa',
      price: 280000,
      seats: 5,
      position: 1,
      endsAt: new Date('2026-12-31T18:00:00-03:00'),
    },
    { eventId: event.id, code: 'regular', label: 'Precio regular', price: 380000, seats: 7, position: 2 },
  ])
  .onConflictDoUpdate({
    target: [ticketTiers.eventId, ticketTiers.code],
    set: {
      label: sql`excluded.label`,
      price: sql`excluded.price`,
      seats: sql`excluded.seats`,
      position: sql`excluded.position`,
      endsAt: sql`excluded.ends_at`,
    },
  });

console.log(`Edición lista: ${event.slug} (${event.id})`);
await (db.$client as { end(): Promise<void> }).end();
