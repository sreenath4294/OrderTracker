import { describe, expect, it } from 'vitest';
import {
  currentPrice,
  lineDescription,
  priceHistoryOf,
  priceOn,
  priceUnitSuffix,
  upcomingPrices,
  validateEffectiveFrom,
  withScheduledPrice,
} from './productPricing';

const history = [
  { price: 100, effectiveFrom: '2026-12-01' },
  { price: 120, effectiveFrom: '2027-01-01' },
];

describe('priceHistoryOf', () => {
  it('uses the stored price for products saved before price history existed', () => {
    expect(priceHistoryOf({ price: 450 })).toEqual([{ price: 450, effectiveFrom: '1900-01-01' }]);
  });
});

describe('priceOn and currentPrice', () => {
  it('uses the latest price that has started by the date', () => {
    expect(priceOn(history, '2026-12-22')).toBe(100);
    expect(priceOn(history, '2027-01-01')).toBe(120);
    expect(priceOn(history, '2026-11-30')).toBe(null);
  });

  it('keeps the old price until a scheduled price starts', () => {
    const product = { price: 100, priceHistory: history };
    expect(currentPrice(product, '2026-12-31')).toBe(100);
    expect(currentPrice(product, '2027-01-02')).toBe(120);
  });
});

describe('withScheduledPrice', () => {
  it('adds a price from a date, replacing one that starts the same day', () => {
    const result = withScheduledPrice(history, 130, '2027-01-01');
    expect(result).toEqual([
      { price: 100, effectiveFrom: '2026-12-01' },
      { price: 130, effectiveFrom: '2027-01-01' },
    ]);
    expect(withScheduledPrice(history, 110, '2027-03-01').map((e) => e.effectiveFrom)).toEqual([
      '2026-12-01',
      '2027-01-01',
      '2027-03-01',
    ]);
  });

  it('lists only prices that start after today', () => {
    expect(upcomingPrices(history, '2026-12-22')).toEqual([{ price: 120, effectiveFrom: '2027-01-01' }]);
  });
});

describe('validateEffectiveFrom', () => {
  it('allows today or later, and rejects past or invalid dates', () => {
    expect(validateEffectiveFrom('2026-12-22', '2026-12-22')).toBe('');
    expect(validateEffectiveFrom('2026-12-21', '2026-12-22')).toMatch(/past/);
    expect(validateEffectiveFrom('', '2026-12-22')).toMatch(/Choose/);
  });
});

describe('unit wording', () => {
  it('uses box, bag or kg for the price unit', () => {
    expect(priceUnitSuffix('box')).toBe('box');
    expect(priceUnitSuffix('bag', 'fixed')).toBe('bag');
    expect(priceUnitSuffix('bag', 'variable')).toBe('kg');
  });

  it('describes an order line', () => {
    expect(lineDescription({ packType: 'bag', weighing: 'fixed', quantity: 2, weightPerUnit: 1, unitPrice: 90 })).toBe(
      '2 bags × 1.00 kg @ ₹90.00/bag',
    );
    expect(lineDescription({ packType: 'box', quantity: 1, weightPerUnit: 5, unitPrice: 900 })).toBe(
      '1 box × 5.00 kg @ ₹900.00/box',
    );
  });
});
