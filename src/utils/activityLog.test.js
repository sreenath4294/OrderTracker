import { describe, expect, it } from 'vitest';
import { describeActivity } from './activityLog';

const paymentModes = [{ id: 'pm_credit', label: 'Credit', active: true }, { id: 'pm_paid', label: 'Paid', active: true }];

describe('describeActivity', () => {
  it('describes a created order', () => {
    const result = describeActivity({
      action: 'create',
      userName: 'Ravi',
      newValue: { orderNumber: 'ORD-0001', customerName: 'Sai Hotel', deliveryDate: '2026-12-23', totalAmount: 4741.875, totalWeight: 25.05 },
    });
    expect(result.title).toBe('Created by Ravi');
    expect(result.lines).toEqual(['ORD-0001 for Sai Hotel', 'Delivery 23 Dec 2026', 'Total ₹4,741.88 · 25.05 kg']);
  });

  it('describes edited fields with old and new values, using current payment mode names', () => {
    const result = describeActivity(
      {
        action: 'edit',
        userName: 'Anita',
        oldValue: { deliveryDate: '2026-12-23', paymentMode: 'pm_credit', notes: '' },
        newValue: { deliveryDate: '2026-12-24', paymentMode: 'pm_paid', notes: 'Back door' },
      },
      { paymentModes },
    );
    expect(result.title).toBe('Edited by Anita');
    expect(result.lines).toEqual([
      'Delivery date: 23 Dec 2026 → 24 Dec 2026',
      'Payment mode: Credit → Paid',
      'Notes: (none) → Back door',
    ]);
  });

  it('describes product changes', () => {
    const result = describeActivity({
      action: 'edit',
      userName: 'Anita',
      oldValue: { items: [{ productName: 'Fries', packType: 'box', quantity: 2, unitPrice: 900 }] },
      newValue: { items: [{ productName: 'Nuggets', packType: 'bag', quantity: 3, weightPerUnit: 2.35, unitPrice: 187.5 }] },
    });
    expect(result.lines).toEqual([
      'Products before: Fries 2 @ ₹900.00/box',
      'Products after: Nuggets 3 × 2.35 kg @ ₹187.50/kg',
    ]);
  });

  it('describes a cancellation with its reason', () => {
    const result = describeActivity({
      action: 'status',
      userName: 'Ravi',
      oldValue: { status: 'Delivered' },
      newValue: { status: 'Cancelled', reason: 'Customer returned goods' },
    });
    expect(result.title).toBe('Status changed by Ravi');
    expect(result.lines).toEqual(['Status: Delivered → Cancelled', 'Reason: Customer returned goods']);
  });
});

describe('route run entries', () => {
  it('describes adding and removing an order', () => {
    const run = { routeRunId: 'x', routeName: 'Ameerpet route', date: '2026-12-23', vehicleName: 'Van 1' };
    expect(describeActivity({ action: 'assign', userName: 'Ravi', newValue: run })).toEqual({
      title: 'Added to route run by Ravi',
      lines: ['Ameerpet route · 23 Dec 2026 · Van 1'],
    });
    expect(describeActivity({ action: 'unassign', userName: 'Ravi', oldValue: run }).title).toBe('Removed from route run by Ravi');
  });
});

describe('payment entries', () => {
  it('describes a recorded payment and an automatic one', () => {
    const manual = describeActivity(
      { action: 'payment', userName: 'Ravi', newValue: { amount: 400, mode: 'pm_credit', date: '2026-12-23', notes: 'Cash', automatic: false } },
      { paymentModes },
    );
    expect(manual.title).toBe('Payment recorded by Ravi');
    expect(manual.lines).toEqual(['₹400.00 · Credit', 'Date 23 Dec 2026', 'Notes: Cash']);

    const auto = describeActivity(
      { action: 'payment', userName: 'Ravi', newValue: { amount: 900, mode: 'pm_paid', date: '2026-12-23', automatic: true } },
      { paymentModes },
    );
    expect(auto.lines[0]).toBe('₹900.00 · Paid · automatic');
  });
});
