import { and, count, eq, gt, inArray, or } from 'drizzle-orm';
import type { Reader } from '../db/database.js';
import { registrations } from '../db/schema.js';

/**
 * Lugares ocupados de una edición:
 *  - pagados y con comprobante enviado (pendientes de revisión) cuentan siempre;
 *  - los pendientes de pago cuentan solo mientras no venza su reserva (`holdExpiresAt`).
 */
export async function countHeldSeats(db: Reader, eventId: string, now: Date): Promise<number> {
  const [row] = await db
    .select({ held: count() })
    .from(registrations)
    .where(
      and(
        eq(registrations.eventId, eventId),
        or(
          inArray(registrations.status, ['paid', 'receipt_submitted']),
          and(eq(registrations.status, 'pending_payment'), gt(registrations.holdExpiresAt, now)),
        ),
      ),
    );
  return row?.held ?? 0;
}
