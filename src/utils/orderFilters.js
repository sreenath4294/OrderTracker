// Order list filtering and sorting. Pure functions.
// Filters are kept in the URL (e.g. /orders?status=New&date=2026-12-23) so the dashboard can link to them.

import { ORDER_STATUS_LIST, PAYMENT_STATUS_LIST } from './orderCalc';
import { isValidISODate } from './dates';

export const FILTER_KEYS = Object.freeze(['date', 'status', 'customer', 'payment', 'run']);

export function parseOrderFilters(searchParams) {
  const get = (key) => searchParams.get(key) ?? '';
  const date = get('date');
  const status = get('status');
  const payment = get('payment');
  return {
    date: isValidISODate(date) ? date : '',
    status: ORDER_STATUS_LIST.includes(status) ? status : '',
    customer: get('customer'),
    payment: PAYMENT_STATUS_LIST.includes(payment) ? payment : '',
    run: get('run'),
  };
}

// Returns a plain object of the non-empty filters, for setSearchParams.
export function filtersToParams(filters) {
  return Object.fromEntries(FILTER_KEYS.filter((key) => filters[key]).map((key) => [key, filters[key]]));
}

export function hasActiveFilters(filters) {
  return FILTER_KEYS.some((key) => filters[key]);
}

export function filterOrders(orders, filters) {
  return orders.filter(
    (order) =>
      (!filters.date || order.deliveryDate === filters.date) &&
      (!filters.status || order.status === filters.status) &&
      (!filters.customer || order.customerId === filters.customer) &&
      (!filters.payment || order.paymentStatus === filters.payment) &&
      (!filters.run || order.routeRunId === filters.run),
  );
}

function createdMillis(order) {
  const value = order.createdAt;
  if (value?.toMillis) return value.toMillis();
  if (typeof value === 'number') return value;
  return Number.MAX_SAFE_INTEGER; // not yet confirmed by the server: treat as newest
}

/**
 * Latest delivery date first (agreed 2026-12-22); within the same date, newest order first.
 */
export function sortOrders(orders) {
  return [...orders].sort((a, b) => {
    const byDate = String(b.deliveryDate ?? '').localeCompare(String(a.deliveryDate ?? ''));
    return byDate !== 0 ? byDate : createdMillis(b) - createdMillis(a);
  });
}

// Total weight of orders, leaving out cancelled ones.
export function sumWeight(orders) {
  return orders.filter((o) => o.status !== 'Cancelled').reduce((sum, o) => sum + (Number(o.totalWeight) || 0), 0);
}
