import { validateStatusChange } from './orderCalc';
import { describe, expect, it } from 'vitest';
import {
  calcLine,
  calcOrderTotals,
  calcPaymentSummary,
  canCancelOrder,
  canEditOrder,
  formatOrderNumber,
  ORDER_STATUS,
  validateCancelReason,
} from './orderCalc';

describe('calcLine', () => {
  it('box line: weight is boxes × fixed weight, total is boxes × price per box', () => {
    expect(calcLine({ packType: 'box', quantity: 3, weightPerUnit: 5, unitPrice: 900 })).toEqual({
      lineWeight: 15,
      lineTotal: 2700,
    });
  });

  it('bag line: weight is bags × kg per bag, total is weight × price per kg', () => {
    expect(calcLine({ packType: 'bag', quantity: 3, weightPerUnit: 2.35, unitPrice: 187.5 })).toEqual({
      lineWeight: 7.05,
      lineTotal: 1321.875,
    });
  });

  it('keeps full precision on line totals (no rounding to the paisa)', () => {
    expect(calcLine({ packType: 'bag', quantity: 1, weightPerUnit: 1.25, unitPrice: 99.99 }).lineTotal).toBe(124.9875);
  });

  it('a box total does not depend on weight', () => {
    expect(calcLine({ packType: 'box', quantity: 2, weightPerUnit: 10, unitPrice: 450 }).lineTotal).toBe(900);
  });
});

describe('calcOrderTotals', () => {
  const lines = [
    { packType: 'box', quantity: 3, weightPerUnit: 5, unitPrice: 900 }, // 15 kg, 2700
    { packType: 'bag', quantity: 3, weightPerUnit: 2.35, unitPrice: 187.5 }, // 7.05 kg, 1321.875
    { packType: 'bag', quantity: 2, weightPerUnit: 1.5, unitPrice: 240 }, // 3 kg, 720
  ];

  it('an order with three lines has the correct total weight and amount', () => {
    expect(calcOrderTotals(lines)).toEqual({ totalWeight: 25.05, totalAmount: 4741.88 });
  });

  it('rounds only the order total, after adding full-precision lines', () => {
    const twoLines = [
      { packType: 'bag', quantity: 1, weightPerUnit: 1.25, unitPrice: 99.99 }, // 124.9875
      { packType: 'bag', quantity: 1, weightPerUnit: 1.25, unitPrice: 99.99 }, // 124.9875
    ];
    // Rounding each line first would give 124.99 + 124.99 = 249.98.
    expect(calcOrderTotals(twoLines).totalAmount).toBe(249.98);
    const threeLines = [...twoLines, twoLines[0]];
    // 374.9625 -> 374.96 (rounding lines first would give 374.97).
    expect(calcOrderTotals(threeLines).totalAmount).toBe(374.96);
  });

  it('adds the tax placeholder', () => {
    expect(calcOrderTotals(lines, 0).totalAmount).toBe(4741.88);
  });

  it('is zero for no lines', () => {
    expect(calcOrderTotals([])).toEqual({ totalWeight: 0, totalAmount: 0 });
  });
});

describe('calcPaymentSummary', () => {
  it('is Unpaid when nothing is paid', () => {
    expect(calcPaymentSummary(1000, 0)).toEqual({ amountPaid: 0, balanceDue: 1000, paymentStatus: 'Unpaid' });
  });

  it('is Partly Paid after a partial payment', () => {
    expect(calcPaymentSummary(1000, 400)).toEqual({ amountPaid: 400, balanceDue: 600, paymentStatus: 'Partly Paid' });
  });

  it('is Paid when the balance reaches zero', () => {
    expect(calcPaymentSummary(4741.88, 4741.88)).toEqual({ amountPaid: 4741.88, balanceDue: 0, paymentStatus: 'Paid' });
  });
});

describe('order numbers and editing', () => {
  it('formats sequential order numbers', () => {
    expect(formatOrderNumber(1)).toBe('ORD-0001');
    expect(formatOrderNumber(42)).toBe('ORD-0042');
    expect(formatOrderNumber(12345)).toBe('ORD-12345');
  });

  it('allows editing unless cancelled', () => {
    expect(canEditOrder({ status: ORDER_STATUS.DELIVERED })).toBe(true);
    expect(canEditOrder({ status: ORDER_STATUS.CANCELLED })).toBe(false);
  });
});

describe('cancelling', () => {
  it('can cancel at any status, even after delivery, but not twice', () => {
    expect(canCancelOrder({ status: ORDER_STATUS.DELIVERED })).toBe(true);
    expect(canCancelOrder({ status: ORDER_STATUS.OUT_FOR_DELIVERY })).toBe(true);
    expect(canCancelOrder({ status: ORDER_STATUS.CANCELLED })).toBe(false);
  });

  it('requires a reason', () => {
    expect(validateCancelReason('  ')).toMatch(/Enter why/);
    expect(validateCancelReason('x'.repeat(301))).toMatch(/300/);
    expect(validateCancelReason('Shop closed')).toBe('');
  });
});

describe('manual status change', () => {
  it('needs a different status and a reason, and does not allow cancelling', () => {
    expect(validateStatusChange('New', 'Delivered', 'Delivered by hand')).toBe('');
    expect(validateStatusChange('New', 'New', 'x')).toMatch(/already/);
    expect(validateStatusChange('New', 'Cancelled', 'x')).toMatch(/Cancel order/);
    expect(validateStatusChange('New', 'Delivered', '  ')).toMatch(/Enter a reason/);
    expect(validateStatusChange('New', 'Lost', 'x')).toMatch(/Choose/);
  });
});

describe('fixed-weight bags', () => {
  it('are priced per bag, with the fixed weight counted for the load', () => {
    expect(calcLine({ packType: 'bag', weighing: 'fixed', quantity: 3, weightPerUnit: 1, unitPrice: 90 })).toEqual({
      lineWeight: 3,
      lineTotal: 270,
    });
  });
});
