import { describe, expect, it } from 'vitest';
import { filterOrders, filtersToParams, hasActiveFilters, parseOrderFilters, sortOrders, sumWeight } from './orderFilters';

const ts = (ms) => ({ toMillis: () => ms });
const orders = [
  { id: 'a', deliveryDate: '2026-12-22', createdAt: ts(1), status: 'New', customerId: 'c1', paymentStatus: 'Unpaid', totalWeight: 10 },
  { id: 'b', deliveryDate: '2026-12-23', createdAt: ts(2), status: 'Delivered', customerId: 'c2', paymentStatus: 'Paid', totalWeight: 5 },
  { id: 'c', deliveryDate: '2026-12-23', createdAt: ts(3), status: 'Cancelled', customerId: 'c1', paymentStatus: 'Unpaid', totalWeight: 7 },
  { id: 'd', deliveryDate: '2026-12-23', createdAt: null, status: 'New', customerId: 'c1', paymentStatus: 'Unpaid', totalWeight: 1 },
];

describe('parseOrderFilters', () => {
  it('reads valid filters from the URL and ignores invalid ones', () => {
    const params = new URLSearchParams('date=2026-12-23&status=New&customer=c1&payment=Paid');
    expect(parseOrderFilters(params)).toEqual({ date: '2026-12-23', status: 'New', customer: 'c1', payment: 'Paid', run: '' });
    expect(parseOrderFilters(new URLSearchParams('date=tomorrow&status=Lost&payment=Maybe'))).toEqual({
      date: '',
      status: '',
      customer: '',
      payment: '',
      run: '',
    });
  });

  it('round-trips through URL params', () => {
    const filters = { date: '2026-12-23', status: '', customer: 'c1', payment: '' };
    expect(filtersToParams(filters)).toEqual({ date: '2026-12-23', customer: 'c1' });
    expect(hasActiveFilters(filters)).toBe(true);
    expect(hasActiveFilters({ date: '', status: '', customer: '', payment: '' })).toBe(false);
  });
});

describe('filterOrders', () => {
  it('combines filters', () => {
    const result = filterOrders(orders, { date: '2026-12-23', status: '', customer: 'c1', payment: 'Unpaid', run: '' });
    expect(result.map((o) => o.id)).toEqual(['c', 'd']);
  });

  it('returns everything with no filters', () => {
    expect(filterOrders(orders, { date: '', status: '', customer: '', payment: '' })).toHaveLength(4);
  });
});

describe('sortOrders', () => {
  it('puts the latest delivery date first, then the newest order', () => {
    expect(sortOrders(orders).map((o) => o.id)).toEqual(['d', 'c', 'b', 'a']);
  });
});

describe('sumWeight', () => {
  it('leaves out cancelled orders', () => {
    expect(sumWeight(orders)).toBe(16);
  });
});

describe('route run filter', () => {
  it('keeps only orders on the chosen run', () => {
    const list = [{ id: 'x', routeRunId: 'r1' }, { id: 'y', routeRunId: null }];
    expect(filterOrders(list, { run: 'r1' }).map((o) => o.id)).toEqual(['x']);
  });
});
