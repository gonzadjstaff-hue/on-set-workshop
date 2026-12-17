import { TicketTier } from './models';

export type SalesState =
  | { status: 'open'; tier: TicketTier; seatsLeftInTier: number; seatsLeftTotal: number }
  | { status: 'sold-out'; seatsLeftTotal: 0 };

/**
 * Decide qué tramo de venta está vigente.
 * Los tramos se llenan en orden. Un tramo se saltea si ya se vendieron todos
 * sus lugares o si pasó su fecha de cierre (los lugares sin vender pasan al siguiente).
 */
export function resolveSales(
  tiers: readonly TicketTier[],
  totalSeats: number,
  soldSeats: number,
  now: Date,
): SalesState {
  const sold = Math.max(0, soldSeats);
  if (sold >= totalSeats) return { status: 'sold-out', seatsLeftTotal: 0 };

  let capacityEnd = 0;
  for (const tier of tiers) {
    capacityEnd += tier.seats;
    const full = sold >= capacityEnd;
    const expired = tier.endsAt !== undefined && now.getTime() >= new Date(tier.endsAt).getTime();
    if (full || expired) continue;
    return {
      status: 'open',
      tier,
      seatsLeftInTier: Math.min(capacityEnd, totalSeats) - sold,
      seatsLeftTotal: totalSeats - sold,
    };
  }
  return { status: 'sold-out', seatsLeftTotal: 0 };
}
