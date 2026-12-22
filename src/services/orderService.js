import {
  collection,
  doc,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  where,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';
import { db } from './firebase';
import { trackWrite } from './writeTracker';
import { calcPaymentSummary, formatOrderNumber, ORDER_STATUS } from '../utils/orderCalc';

export const ORDERS_COLLECTION = 'orders';
export const ACTIVITY_LOG = 'activityLog';
const ORDER_COUNTER = doc(db, 'counters', 'orders');

// Times saved with serverTimestamp() read as a local estimate until the server confirms them,
// so new orders and log entries sort correctly straight away.
const READ_OPTIONS = { serverTimestamps: 'estimate' };

/**
 * All orders, live.
 * TEST VERSION: loads every order and filters on the device. For production volumes,
 * query a date range instead (e.g. where('deliveryDate', '>=', from)).
 */
export function subscribeToOrders(onChange, onError) {
  return onSnapshot(
    collection(db, ORDERS_COLLECTION),
    (snapshot) => onChange(snapshot.docs.map((d) => ({ id: d.id, ...d.data(READ_OPTIONS) }))),
    onError,
  );
}

// Orders on one route run, live.
export function subscribeToOrdersForRun(runId, onChange, onError) {
  return onSnapshot(
    query(collection(db, ORDERS_COLLECTION), where('routeRunId', '==', runId)),
    (snapshot) => onChange(snapshot.docs.map((d) => ({ id: d.id, ...d.data(READ_OPTIONS) }))),
    onError,
  );
}

// An order's activity log, newest first.
export function subscribeToActivityLog(orderId, onChange, onError) {
  return onSnapshot(
    query(collection(db, ORDERS_COLLECTION, orderId, ACTIVITY_LOG), orderBy('timestamp', 'desc')),
    (snapshot) => onChange(snapshot.docs.map((d) => ({ id: d.id, ...d.data(READ_OPTIONS) }))),
    onError,
  );
}

function actor(user) {
  return { uid: user.id, name: user.name || user.email || '' };
}

function logEntry(user, action, oldValue, newValue) {
  return {
    action,
    oldValue: oldValue ?? null,
    newValue: newValue ?? null,
    userId: user.id,
    userName: user.name || user.email || '',
    timestamp: serverTimestamp(),
  };
}

export function subscribeToOrder(orderId, onChange, onError) {
  return onSnapshot(
    doc(db, ORDERS_COLLECTION, orderId),
    (snapshot) => onChange(snapshot.exists() ? { id: snapshot.id, ...snapshot.data(READ_OPTIONS) } : null),
    onError,
  );
}

/**
 * Creates an order with the next sequential order number (ORD-0001, ...).
 * The counter, the order and its "create" activity entry are written in one transaction,
 * so two staff saving at the same moment can never get the same number.
 * Transactions need a connection, so creating an order requires being online.
 *
 * data: output of validateOrderForm (customer, date, payment mode, notes, items, totals).
 * Returns { id, orderNumber }.
 */
export async function createOrder(data, user) {
  const orderRef = doc(collection(db, ORDERS_COLLECTION));
  const logRef = doc(collection(db, ORDERS_COLLECTION, orderRef.id, ACTIVITY_LOG));

  const orderNumber = await runTransaction(db, async (transaction) => {
    const counter = await transaction.get(ORDER_COUNTER);
    const next = (counter.exists() ? Number(counter.data().lastNumber) || 0 : 0) + 1;
    const number = formatOrderNumber(next);
    const payment = calcPaymentSummary(data.totalAmount, 0);

    transaction.set(ORDER_COUNTER, { lastNumber: next });
    transaction.set(orderRef, {
      orderNumber: number,
      ...data,
      ...payment,
      routeRunId: null,
      status: ORDER_STATUS.NEW,
      createdBy: actor(user),
      createdAt: serverTimestamp(),
      updatedBy: actor(user),
      updatedAt: serverTimestamp(),
    });
    transaction.set(
      logRef,
      logEntry(user, 'create', null, {
        orderNumber: number,
        customerName: data.customerName,
        deliveryDate: data.deliveryDate,
        totalWeight: data.totalWeight,
        totalAmount: data.totalAmount,
      }),
    );
    return number;
  });

  return { id: orderRef.id, orderNumber };
}

/**
 * Saves edits to an order and logs the changed fields, in one batch.
 * Works offline (the batch is queued). Balance and payment status are recalculated
 * from the order's existing amountPaid.
 * changes: { oldValue, newValue } from diffOrder.
 */
export function updateOrder(order, data, changes, user) {
  const batch = writeBatch(db);
  const orderRef = doc(db, ORDERS_COLLECTION, order.id);
  const { balanceDue, paymentStatus } = calcPaymentSummary(data.totalAmount, order.amountPaid ?? 0);

  batch.update(orderRef, {
    ...data,
    balanceDue,
    paymentStatus,
    updatedBy: actor(user),
    updatedAt: serverTimestamp(),
  });
  batch.set(doc(collection(db, ORDERS_COLLECTION, order.id, ACTIVITY_LOG)), logEntry(user, 'edit', changes.oldValue, changes.newValue));

  return trackWrite(batch.commit());
}

/**
 * Cancels an order with a reason (allowed at any status, even after delivery).
 * The order stays in the history; cancelled orders are left out of route run loads.
 * Works offline (batch).
 */
export function cancelOrder(order, reason, user) {
  const batch = writeBatch(db);
  batch.update(doc(db, ORDERS_COLLECTION, order.id), {
    status: ORDER_STATUS.CANCELLED,
    cancelReason: reason,
    updatedBy: actor(user),
    updatedAt: serverTimestamp(),
  });
  batch.set(
    doc(collection(db, ORDERS_COLLECTION, order.id, ACTIVITY_LOG)),
    logEntry(user, 'status', { status: order.status }, { status: ORDER_STATUS.CANCELLED, reason }),
  );
  return trackWrite(batch.commit());
}

function runSummary(run) {
  return { routeRunId: run.id, routeName: run.routeName, date: run.date, vehicleName: run.vehicleName };
}

/**
 * Puts an order on a route run: status becomes Assigned. Logged on the order.
 * The payload warning is shown by the screen before calling this. Works offline (batch).
 */
export function assignOrderToRun(order, run, user) {
  const batch = writeBatch(db);
  batch.update(doc(db, ORDERS_COLLECTION, order.id), {
    routeRunId: run.id,
    status: ORDER_STATUS.ASSIGNED,
    updatedBy: actor(user),
    updatedAt: serverTimestamp(),
  });
  batch.set(doc(collection(db, ORDERS_COLLECTION, order.id, ACTIVITY_LOG)), logEntry(user, 'assign', null, runSummary(run)));
  return trackWrite(batch.commit());
}

/** Takes an order off its route run (before dispatch): status goes back to New. Logged on the order. */
export function unassignOrderFromRun(order, run, user) {
  const batch = writeBatch(db);
  batch.update(doc(db, ORDERS_COLLECTION, order.id), {
    routeRunId: null,
    status: ORDER_STATUS.NEW,
    updatedBy: actor(user),
    updatedAt: serverTimestamp(),
  });
  batch.set(doc(collection(db, ORDERS_COLLECTION, order.id, ACTIVITY_LOG)), logEntry(user, 'unassign', runSummary(run), null));
  return trackWrite(batch.commit());
}
