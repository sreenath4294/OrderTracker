// Dashboard summaries. Pure functions.
// Cancelled orders are left out of totals but shown in the status breakdown for today.

import { calcRunLoad, sortRuns } from './routeRuns';
import { ORDER_STATUS, ORDER_STATUS_LIST } from './orderCalc';

// Today's orders: total (not cancelled) and a count per status (including Cancelled).
export function summarizeDay(orders, date) {
  const dayOrders = orders.filter((o) => o.deliveryDate === date);
  const byStatus = Object.fromEntries(ORDER_STATUS_LIST.map((status) => [status, dayOrders.filter((o) => o.status === status).length]));
  return {
    total: dayOrders.filter((o) => o.status !== ORDER_STATUS.CANCELLED).length,
    byStatus,
  };
}

// Orders due on a date, not counting cancelled ones.
export function countDueOn(orders, date) {
  return orders.filter((o) => o.deliveryDate === date && o.status !== ORDER_STATUS.CANCELLED).length;
}

// Route runs on a date, with each run's load against its payload.
export function runsOn(runs, orders, date) {
  return sortRuns(runs.filter((run) => run.date === date)).map((run) => {
    const onRun = orders.filter((o) => o.routeRunId === run.id);
    return {
      run,
      load: calcRunLoad(onRun, run.payloadKg),
      orderCount: onRun.filter((o) => o.status !== ORDER_STATUS.CANCELLED).length,
    };
  });
}
