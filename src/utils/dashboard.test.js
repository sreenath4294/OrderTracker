import { describe, expect, it } from 'vitest';
import { countDueOn, runsOn, summarizeDay } from './dashboard';
import { tomorrowISO } from './dates';

const orders = [
  { id: 'a', deliveryDate: '2026-12-22', status: 'New', routeRunId: 'r1', totalWeight: 600 },
  { id: 'b', deliveryDate: '2026-12-22', status: 'Delivered', routeRunId: 'r1', totalWeight: 500 },
  { id: 'c', deliveryDate: '2026-12-22', status: 'Cancelled', routeRunId: 'r1', totalWeight: 900 },
  { id: 'd', deliveryDate: '2026-12-23', status: 'New', routeRunId: null, totalWeight: 40 },
];
const runs = [
  { id: 'r1', date: '2026-12-22', routeName: 'Ameerpet', payloadKg: 1500 },
  { id: 'r2', date: '2026-12-23', routeName: 'Kukatpally', payloadKg: 800 },
];

describe('summarizeDay', () => {
  it('counts today\'s orders, leaving out cancelled ones from the total', () => {
    const summary = summarizeDay(orders, '2026-12-22');
    expect(summary.total).toBe(2);
    expect(summary.byStatus.New).toBe(1);
    expect(summary.byStatus.Delivered).toBe(1);
    expect(summary.byStatus.Cancelled).toBe(1);
    expect(summary.byStatus['Out for Delivery']).toBe(0);
  });
});

describe('countDueOn', () => {
  it('counts orders due on a date, excluding cancelled', () => {
    expect(countDueOn(orders, '2026-12-22')).toBe(2);
    expect(countDueOn(orders, '2026-12-24')).toBe(0);
  });
});

describe('runsOn', () => {
  it('shows each run on the date with its load, leaving out cancelled orders', () => {
    const result = runsOn(runs, orders, '2026-12-22');
    expect(result).toHaveLength(1);
    expect(result[0].run.id).toBe('r1');
    expect(result[0].load.totalWeight).toBe(1100);
    expect(result[0].orderCount).toBe(2);
  });
});

describe('tomorrowISO', () => {
  it('moves across month and year ends', () => {
    expect(tomorrowISO(new Date(2026, 11, 22))).toBe('2026-12-23');
    expect(tomorrowISO(new Date(2026, 11, 31))).toBe('2027-01-01');
  });
});
