import { priceFor, resolveSales } from './pricing.js';

const tiers = [
  { code: 'presale', price: 250000, seats: 5, endsAt: new Date('2026-12-28T02:59:59Z') },
  { code: 'regular', price: 350000, seats: 7, endsAt: null },
];
const during = new Date('2026-12-23T15:00:00Z');
const after = new Date('2026-12-29T00:00:00Z');

describe('resolveSales', () => {
  it('uses presale while seats and time remain', () => {
    const s = resolveSales(tiers, 12, 2, during);
    expect(s.status === 'open' && s.tier.code).toBe('presale');
    expect(s.status === 'open' && s.seatsLeftInTier).toBe(3);
  });

  it('moves to regular once the 5 presale seats are gone', () => {
    const s = resolveSales(tiers, 12, 5, during);
    expect(s.status === 'open' && s.tier.code).toBe('regular');
  });

  it('moves to regular after the presale deadline and keeps the unsold seats', () => {
    const s = resolveSales(tiers, 12, 1, after);
    expect(s.status === 'open' && s.tier.code).toBe('regular');
    expect(s.status === 'open' && s.seatsLeftInTier).toBe(11);
  });

  it('is sold out at 12', () => {
    expect(resolveSales(tiers, 12, 12, during).status).toBe('sold-out');
  });
});

describe('priceFor', () => {
  it('takes 10% off only for transfers', () => {
    expect(priceFor(280000, 'transfer')).toBe(252000);
    expect(priceFor(380000, 'transfer')).toBe(342000);
    expect(priceFor(280000, 'mercadopago')).toBe(280000);
  });
});
