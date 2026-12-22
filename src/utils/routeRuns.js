// Route runs: payload calculations, rules and validation. Pure functions.
// A route run is a route assigned to a vehicle for one date. Orders point to it with routeRunId.

import { isValidISODate } from './dates';
import { ORDER_STATUS } from './orderCalc';
import { roundTo } from './numbers';

export const RUN_STATUS = Object.freeze({
  PLANNED: 'Planned',
  DISPATCHED: 'Dispatched',
  COMPLETED: 'Completed',
});

// Load turns amber at 90% and red above 100% of the vehicle's payload.
export const WARNING_PERCENT = 90;

// Key that makes a run unique per route and date (stored in routeRunKeys/{key}).
export function runKey(date, routeId) {
  return `${date}_${routeId}`;
}

function activeWeight(orders) {
  return orders
    .filter((order) => order.status !== ORDER_STATUS.CANCELLED)
    .reduce((sum, order) => sum + (Number(order.totalWeight) || 0), 0);
}

/**
 * Load of a run from its orders (cancelled orders excluded), plus extraKg if given.
 * level: 'ok' below 90%, 'warning' from 90% to 100%, 'over' above 100%.
 */
export function calcRunLoad(orders, payloadKg, extraKg = 0) {
  const totalWeight = roundTo(activeWeight(orders) + (Number(extraKg) || 0), 2);
  const payload = Number(payloadKg) || 0;
  const percent = payload > 0 ? roundTo((totalWeight / payload) * 100, 1) : 0;
  let level = 'ok';
  if (payload > 0 && totalWeight > payload) level = 'over';
  else if (percent >= WARNING_PERCENT) level = 'warning';
  return { totalWeight, payloadKg: payload, percent, level };
}

/**
 * Would the run go over its payload if `order` were on it?
 * Works for adding a new order and for editing one already on the run (its old weight is replaced).
 */
export function checkPayload(runOrders, payloadKg, order) {
  const others = runOrders.filter((o) => o.id !== order.id);
  const load = calcRunLoad(others, payloadKg, order.status === ORDER_STATUS.CANCELLED ? 0 : order.totalWeight);
  return { ...load, exceeds: load.level === 'over' };
}

export function canAddOrderToRun(order, run) {
  return (
    run.status === RUN_STATUS.PLANNED &&
    order.status === ORDER_STATUS.NEW &&
    !order.routeRunId &&
    order.deliveryDate === run.date
  );
}

// Orders can be removed before the run is dispatched (while the order is Assigned).
export function canRemoveOrderFromRun(order, run) {
  return Boolean(run) && run.status === RUN_STATUS.PLANNED && order.status === ORDER_STATUS.ASSIGNED;
}

export function canEditRun(run) {
  return run.status === RUN_STATUS.PLANNED;
}

function orderNumberValue(orderNumber) {
  return Number(String(orderNumber ?? '').replace(/\D/g, '')) || 0;
}

export function sortByOrderNumber(orders) {
  return [...orders].sort((a, b) => orderNumberValue(a.orderNumber) - orderNumberValue(b.orderNumber));
}

// Latest date first, then by route name.
export function sortRuns(runs) {
  return [...runs].sort((a, b) => {
    const byDate = String(b.date ?? '').localeCompare(String(a.date ?? ''));
    return byDate !== 0 ? byDate : String(a.routeName ?? '').localeCompare(String(b.routeName ?? ''));
  });
}

export const EMPTY_RUN_FORM = Object.freeze({ routeId: '', date: '', vehicleId: '' });

export function runToFormValues(run) {
  return { routeId: run.routeId ?? '', date: run.date ?? '', vehicleId: run.vehicleId ?? '', driverId: run.driverId ?? '' };
}

/**
 * Validates the run form. original: the run being edited (its route and vehicle stay allowed if deactivated).
 * Returns { errors, data } with denormalised names and payload.
 */
export function validateRunForm(values, { routes = [], vehicles = [], staff = [], original = null } = {}) {
  const errors = {};
  const route = routes.find((r) => r.id === values.routeId);
  const vehicle = vehicles.find((v) => v.id === values.vehicleId);

  if (!values.routeId) errors.routeId = 'Choose a route.';
  else if (!route || (route.active === false && route.id !== original?.routeId)) errors.routeId = 'This route is not available.';

  if (!values.date) errors.date = 'Choose a date.';
  else if (!isValidISODate(values.date)) errors.date = 'Enter a valid date.';

  if (!values.vehicleId) errors.vehicleId = 'Choose a vehicle.';
  else if (!vehicle || (vehicle.active === false && vehicle.id !== original?.vehicleId)) {
    errors.vehicleId = 'This vehicle is not available.';
  }

  const driver = staff.find((s) => s.id === values.driverId);
  if (!values.driverId) errors.driverId = 'Choose the driver.';
  else if (!driver || (driver.active !== true && driver.id !== original?.driverId)) {
    errors.driverId = 'This staff member is not available.';
  }

  return {
    errors,
    data: {
      routeId: values.routeId,
      routeName: route?.name ?? '',
      date: values.date,
      vehicleId: values.vehicleId,
      vehicleName: vehicle?.name ?? '',
      payloadKg: Number(vehicle?.payloadKg) || 0,
      driverId: values.driverId,
      driverName: driver?.name || driver?.email || '',
    },
  };
}

// ---------- Delivery (step 8) ----------

// Dispatch needs a Planned run with at least one order ready to go (Assigned).
export function canDispatchRun(run, orders) {
  return run.status === RUN_STATUS.PLANNED && Boolean(run.driverId) && orders.some((o) => o.status === ORDER_STATUS.ASSIGNED);
}

export function canCompleteRun(run) {
  return run.status === RUN_STATUS.DISPATCHED;
}

export function canMarkDelivered(order) {
  return order.status === ORDER_STATUS.OUT_FOR_DELIVERY;
}

export function countOutForDelivery(orders) {
  return orders.filter((o) => o.status === ORDER_STATUS.OUT_FOR_DELIVERY).length;
}

export function countDelivered(orders) {
  return orders.filter((o) => o.status === ORDER_STATUS.DELIVERED).length;
}
