export interface TierLike {
  seats: number;
  endsAt: Date | null;
}

export type SalesState<T extends TierLike> =
  | { status: 'open'; tier: T; seatsLeftInTier: number; seatsLeftTotal: number }
  | { status: 'sold-out'; seatsLeftTotal: 0 };

/**
 * Decide qué tramo de venta está vigente. Mismo criterio que el front:
 * los tramos se llenan en orden (`tiers` ya viene ordenado por posición) y se
 * saltea un tramo si se vendieron todos sus lugares o si pasó su fecha de cierre.
 * Los lugares sin vender de un tramo vencido pasan al siguiente.
 */
export function resolveSales<T extends TierLike>(
  tiers: readonly T[],
  totalSeats: number,
  soldSeats: number,
  now: Date,
): SalesState<T> {
  const sold = Math.max(0, soldSeats);
  if (sold >= totalSeats) return { status: 'sold-out', seatsLeftTotal: 0 };

  let capacityEnd = 0;
  for (const tier of tiers) {
    capacityEnd += tier.seats;
    const full = sold >= capacityEnd;
    const expired = tier.endsAt !== null && now.getTime() >= tier.endsAt.getTime();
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

/** Descuento por pagar por transferencia. Mismo valor que `payment.transferDiscount` del front. */
export const TRANSFER_DISCOUNT = 0.1;

/** Precio a cobrar según el medio de pago: el del tramo, con descuento si es transferencia. */
export function priceFor(tierPrice: number, method: 'mercadopago' | 'transfer'): number {
  return method === 'transfer' ? Math.round(tierPrice * (1 - TRANSFER_DISCOUNT)) : tierPrice;
}
