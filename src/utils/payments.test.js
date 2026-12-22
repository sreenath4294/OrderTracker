import { groupOrdersByPaymentStatus } from './payments';
import { describe, expect, it } from 'vitest';
import {
  automaticPaymentAmount,
  calcCustomerAccount,
  filterPayments,
  needsAutoPayment,
  parsePaymentFilters,
  validatePayment,
} from './payments';

const modes = [
  { id: 'pm_paid', label: 'Paid', active: true },
  { id: 'pm_credit', label: 'Credit', active: true },
  { id: 'pm_old', label: 'Old', active: false },
];

describe('automaticPaymentAmount', () => {
  it('is the uncovered part of the total, never negative', () => {
    expect(automaticPaymentAmount(1000, 0)).toBe(1000);
    expect(automaticPaymentAmount(1200, 1000)).toBe(200);
    expect(automaticPaymentAmount(1000, 1200)).toBe(0);
  });
});

describe('needsAutoPayment', () => {
  it('applies only to Paid orders with an uncovered balance', () => {
    expect(needsAutoPayment({ paymentMode: 'pm_paid', totalAmount: 1200 }, { amountPaid: 1000 })).toBe(true);
    expect(needsAutoPayment({ paymentMode: 'pm_paid', totalAmount: 1200 }, { amountPaid: 1200 })).toBe(false);
    expect(needsAutoPayment({ paymentMode: 'pm_credit', totalAmount: 1200 }, { amountPaid: 0 })).toBe(false);
  });
});

describe('validatePayment', () => {
  const base = { amount: '400', mode: 'pm_credit', date: '2026-12-23', notes: '' };

  it('accepts a partial payment on a Credit order', () => {
    const result = validatePayment(base, { balanceDue: 1000, paymentModes: modes });
    expect(result.errors).toEqual({});
    expect(result.data.amount).toBe(400);
    expect(result.overBy).toBe(0);
  });

  it('reports how much an amount is over the balance', () => {
    expect(validatePayment({ ...base, amount: '1200' }, { balanceDue: 1000, paymentModes: modes }).overBy).toBe(200);
  });

  it('treats any payment on a settled order as an overpayment', () => {
    expect(validatePayment(base, { balanceDue: 0, paymentModes: modes }).overBy).toBe(400);
  });

  it('requires an amount, a live payment mode and a valid date', () => {
    const result = validatePayment({ amount: '', mode: 'pm_old', date: 'x' }, { balanceDue: 10, paymentModes: modes });
    expect(Object.keys(result.errors).sort()).toEqual(['amount', 'date', 'mode']);
    expect(result.errors.amount).toBe('Enter the amount received.');
  });
});

describe('filters', () => {
  it('reads valid filters and ignores unknown modes', () => {
    const params = new URLSearchParams('date=2026-12-23&mode=pm_paid&customer=c1');
    expect(parsePaymentFilters(params, ['pm_paid', 'pm_credit'])).toEqual({ date: '2026-12-23', mode: 'pm_paid', customer: 'c1' });
    expect(parsePaymentFilters(new URLSearchParams('mode=zzz'), ['pm_paid']).mode).toBe('');
  });

  it('filters by date, mode and customer together', () => {
    const payments = [
      { id: 'a', date: '2026-12-23', mode: 'pm_paid', customerId: 'c1' },
      { id: 'b', date: '2026-12-23', mode: 'pm_credit', customerId: 'c1' },
      { id: 'c', date: '2026-12-24', mode: 'pm_paid', customerId: 'c1' },
    ];
    expect(filterPayments(payments, { date: '2026-12-23', mode: 'pm_paid', customer: 'c1' }).map((p) => p.id)).toEqual(['a']);
  });
});

describe('calcCustomerAccount', () => {
  const orders = [
    { id: 'o1', status: 'Delivered', totalAmount: 1000 },
    { id: 'o2', status: 'New', totalAmount: 500 },
    { id: 'o3', status: 'Cancelled', totalAmount: 800 },
  ];

  it('bills active orders and nets off payments', () => {
    const payments = [{ orderId: 'o1', amount: 400 }];
    expect(calcCustomerAccount(orders, payments)).toEqual({
      billed: 1500,
      paid: 400,
      paidOnCancelled: 0,
      outstanding: 1100,
      credit: 0,
    });
  });

  it('shows money paid on cancelled orders separately and not as billing', () => {
    const payments = [{ orderId: 'o1', amount: 1000 }, { orderId: 'o3', amount: 200 }];
    expect(calcCustomerAccount(orders, payments)).toMatchObject({ billed: 1500, paid: 1000, paidOnCancelled: 200, outstanding: 500, credit: 0 });
  });

  it('shows credit when the customer has paid more than billed', () => {
    const payments = [{ orderId: 'o1', amount: 1700 }];
    expect(calcCustomerAccount(orders, payments)).toMatchObject({ outstanding: 0, credit: 200 });
  });
});

describe('groupOrdersByPaymentStatus', () => {
  it('splits orders into Paid, Partly paid and Unpaid, leaving out cancelled orders', () => {
    const orders = [
      { id: 'a', status: 'Delivered', paymentStatus: 'Paid', deliveryDate: '2026-12-23', balanceDue: 0, customerId: 'c1', paymentMode: 'pm_paid' },
      { id: 'b', status: 'New', paymentStatus: 'Partly Paid', deliveryDate: '2026-12-23', balanceDue: 300, customerId: 'c1', paymentMode: 'pm_credit' },
      { id: 'c', status: 'New', paymentStatus: 'Unpaid', deliveryDate: '2026-12-22', balanceDue: 500, customerId: 'c2', paymentMode: 'pm_credit' },
      { id: 'd', status: 'Cancelled', paymentStatus: 'Unpaid', deliveryDate: '2026-12-22', balanceDue: 900, customerId: 'c2', paymentMode: 'pm_credit' },
    ];
    const sections = groupOrdersByPaymentStatus(orders, { date: '', mode: '', customer: '' });
    expect(sections.map((s) => s.label)).toEqual(['Paid', 'Partly paid', 'Unpaid']);
    expect(sections.map((s) => s.orders.length)).toEqual([1, 1, 1]);
    expect(sections[2].balance).toBe(500);
  });

  it('applies the date and customer filters', () => {
    const orders = [
      { id: 'a', status: 'New', paymentStatus: 'Unpaid', deliveryDate: '2026-12-23', balanceDue: 10, customerId: 'c1' },
      { id: 'b', status: 'New', paymentStatus: 'Unpaid', deliveryDate: '2026-12-22', balanceDue: 10, customerId: 'c1' },
    ];
    const [, , unpaid] = groupOrdersByPaymentStatus(orders, { date: '2026-12-23', mode: '', customer: 'c1' });
    expect(unpaid.orders.map((o) => o.id)).toEqual(['a']);
  });
});
