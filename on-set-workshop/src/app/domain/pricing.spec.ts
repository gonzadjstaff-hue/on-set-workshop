import { resolveSales } from './pricing';
import { TicketTier } from './models';

const tiers: TicketTier[] = [
  { id: 'presale', label: 'Preventa', price: 250000, seats: 5, endsAt: '2026-12-27T23:59:59-03:00' },
  { id: 'regular', label: 'Regular', price: 350000, seats: 7 },
];
const during = new Date('2026-12-23T12:00:00-03:00');
const after = new Date('2026-12-28T00:00:00-03:00');

describe('resolveSales', () => {
  it('uses the presale tier while seats and time remain', () => {
    const s = resolveSales(tiers, 12, 2, during);
    expect(s.status).toBe('open');
    if (s.status === 'open') {
      expect(s.tier.id).toBe('presale');
      expect(s.seatsLeftInTier).toBe(3);
      expect(s.seatsLeftTotal).toBe(10);
    }
  });

  it('moves to the regular tier when the 5 presale seats are sold', () => {
    const s = resolveSales(tiers, 12, 5, during);
    expect(s.status === 'open' && s.tier.id).toBe('regular');
  });

  it('moves to the regular tier when the presale deadline passes', () => {
    const s = resolveSales(tiers, 12, 1, after);
    expect(s.status).toBe('open');
    if (s.status === 'open') {
      expect(s.tier.id).toBe('regular');
      expect(s.seatsLeftInTier).toBe(11);
    }
  });

  it('is sold out when all 12 seats are taken', () => {
    expect(resolveSales(tiers, 12, 12, during).status).toBe('sold-out');
  });
});
