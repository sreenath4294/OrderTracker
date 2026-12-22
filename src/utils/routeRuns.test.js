import { describe, expect, it } from 'vitest';
import {
  calcRunLoad,
  canAddOrderToRun,
  canEditRun,
  canRemoveOrderFromRun,
  checkPayload,
  runKey,
  sortByOrderNumber,
  sortRuns,
  validateRunForm,
  canDispatchRun,
  canCompleteRun,
  canMarkDelivered,
  countOutForDelivery,
} from './routeRuns';

const orders = [
  { id: 'o1', orderNumber: 'ORD-0010', status: 'Assigned', totalWeight: 600 },
  { id: 'o2', orderNumber: 'ORD-0002', status: 'Assigned', totalWeight: 500 },
  { id: 'o3', orderNumber: 'ORD-0003', status: 'Cancelled', totalWeight: 900 },
];

describe('calcRunLoad', () => {
  it('adds up non-cancelled orders', () => {
    expect(calcRunLoad(orders, 1500)).toEqual({ totalWeight: 1100, payloadKg: 1500, percent: 73.3, level: 'ok' });
  });

  it('turns amber at 90%', () => {
    expect(calcRunLoad(orders, 1500, 250).level).toBe('warning'); // 1350 = 90%
    expect(calcRunLoad(orders, 1500, 400).level).toBe('warning'); // 1500 = 100%
  });

  it('turns red above 100%', () => {
    const load = calcRunLoad(orders, 1500, 520);
    expect(load).toMatchObject({ totalWeight: 1620, percent: 108, level: 'over' });
  });
});

describe('checkPayload', () => {
  it('warns when adding an order would exceed the payload', () => {
    const result = checkPayload(orders, 1500, { id: 'new', status: 'New', totalWeight: 520 });
    expect(result.exceeds).toBe(true);
    expect(result.totalWeight).toBe(1620);
  });

  it('replaces the old weight of an order already on the run (editing)', () => {
    const edited = { ...orders[0], totalWeight: 950 }; // was 600
    expect(checkPayload(orders, 1500, edited)).toMatchObject({ totalWeight: 1450, exceeds: false });
    expect(checkPayload(orders, 1400, edited).exceeds).toBe(true);
  });
});

describe('rules', () => {
  const run = { id: 'r1', status: 'Planned', date: '2026-12-23' };

  it('only adds New, unassigned orders for the same date to a Planned run', () => {
    const order = { status: 'New', routeRunId: null, deliveryDate: '2026-12-23' };
    expect(canAddOrderToRun(order, run)).toBe(true);
    expect(canAddOrderToRun({ ...order, deliveryDate: '2026-12-24' }, run)).toBe(false);
    expect(canAddOrderToRun({ ...order, status: 'Cancelled' }, run)).toBe(false);
    expect(canAddOrderToRun({ ...order, routeRunId: 'other' }, run)).toBe(false);
    expect(canAddOrderToRun(order, { ...run, status: 'Dispatched' })).toBe(false);
  });

  it('removes orders only before dispatch', () => {
    expect(canRemoveOrderFromRun({ status: 'Assigned' }, run)).toBe(true);
    expect(canRemoveOrderFromRun({ status: 'Out for Delivery' }, { ...run, status: 'Dispatched' })).toBe(false);
  });

  it('edits runs only while Planned', () => {
    expect(canEditRun(run)).toBe(true);
    expect(canEditRun({ status: 'Completed' })).toBe(false);
  });
});

describe('sorting and keys', () => {
  it('sorts orders by order number numerically', () => {
    expect(sortByOrderNumber(orders).map((o) => o.orderNumber)).toEqual(['ORD-0002', 'ORD-0003', 'ORD-0010']);
  });

  it('sorts runs by latest date, then route name', () => {
    const runs = [
      { id: 'a', date: '2026-12-22', routeName: 'B' },
      { id: 'b', date: '2026-12-23', routeName: 'Z' },
      { id: 'c', date: '2026-12-23', routeName: 'A' },
    ];
    expect(sortRuns(runs).map((r) => r.id)).toEqual(['c', 'b', 'a']);
  });

  it('builds a unique key per route and date', () => {
    expect(runKey('2026-12-23', 'route1')).toBe('2026-12-23_route1');
  });
});

describe('validateRunForm', () => {
  const routes = [{ id: 'r1', name: 'Ameerpet route', active: true }, { id: 'r2', name: 'Old', active: false }];
  const vehicles = [{ id: 'v1', name: 'Van 1', payloadKg: 1500, active: true }];
  const staff = [
    { id: 'd1', name: 'Ravi', email: 'ravi@x.com', active: true },
    { id: 'd2', name: 'Gone', email: 'gone@x.com', active: false },
  ];
  const full = { routeId: 'r1', date: '2026-12-23', vehicleId: 'v1', driverId: 'd1' };

  it('builds run data with denormalised names, payload and driver', () => {
    const { errors, data } = validateRunForm(full, { routes, vehicles, staff });
    expect(errors).toEqual({});
    expect(data).toEqual({
      routeId: 'r1',
      routeName: 'Ameerpet route',
      date: '2026-12-23',
      vehicleId: 'v1',
      vehicleName: 'Van 1',
      payloadKg: 1500,
      driverId: 'd1',
      driverName: 'Ravi',
    });
  });

  it('requires route, date, vehicle and driver, and blocks inactive routes and staff on new runs', () => {
    expect(Object.keys(validateRunForm({}, { routes, vehicles, staff }).errors).sort()).toEqual(['date', 'driverId', 'routeId', 'vehicleId']);
    expect(validateRunForm({ ...full, routeId: 'r2' }, { routes, vehicles, staff }).errors.routeId).toBeDefined();
    expect(validateRunForm({ ...full, driverId: 'd2' }, { routes, vehicles, staff }).errors.driverId).toBeDefined();
    expect(
      validateRunForm({ ...full, routeId: 'r2', driverId: 'd2' }, { routes, vehicles, staff, original: { routeId: 'r2', driverId: 'd2' } }).errors,
    ).toEqual({});
  });
});

describe('delivery rules', () => {
  it('dispatches a Planned run only when an order is Assigned', () => {
    expect(canDispatchRun({ status: 'Planned', driverId: 'd1' }, [{ status: 'Assigned' }])).toBe(true);
    expect(canDispatchRun({ status: 'Planned', driverId: 'd1' }, [{ status: 'Cancelled' }])).toBe(false);
    expect(canDispatchRun({ status: 'Planned' }, [{ status: 'Assigned' }])).toBe(false);
    expect(canDispatchRun({ status: 'Dispatched' }, [{ status: 'Assigned' }])).toBe(false);
  });

  it('completes only a Dispatched run', () => {
    expect(canCompleteRun({ status: 'Dispatched' })).toBe(true);
    expect(canCompleteRun({ status: 'Planned' })).toBe(false);
  });

  it('marks only Out for Delivery orders as delivered', () => {
    expect(canMarkDelivered({ status: 'Out for Delivery' })).toBe(true);
    expect(canMarkDelivered({ status: 'Assigned' })).toBe(false);
    expect(countOutForDelivery([{ status: 'Out for Delivery' }, { status: 'Delivered' }])).toBe(1);
  });
});
