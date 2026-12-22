import { collection, doc, onSnapshot, runTransaction, serverTimestamp } from 'firebase/firestore';
import { db } from './firebase';
import { RUN_STATUS, runKey } from '../utils/routeRuns';
import { ORDER_STATUS } from '../utils/orderCalc';
import { ACTIVITY_LOG, ORDERS_COLLECTION } from './orderService';

export const ROUTE_RUNS_COLLECTION = 'routeRuns';
// One document per route + date (id "YYYY-MM-DD_routeId"), holding the run's id.
// Creating or moving a run claims its key in a transaction, so duplicates are impossible.
export const ROUTE_RUN_KEYS_COLLECTION = 'routeRunKeys';

const READ_OPTIONS = { serverTimestamps: 'estimate' };

function actor(user) {
  return { uid: user.id, name: user.name || user.email || '' };
}

function duplicateError(data) {
  const error = new Error('Duplicate route run');
  error.userMessage = `${data.routeName} already has a run on ${data.date}. Open that run instead.`;
  return error;
}

export function subscribeToRouteRuns(onChange, onError) {
  return onSnapshot(
    collection(db, ROUTE_RUNS_COLLECTION),
    (snapshot) => onChange(snapshot.docs.map((d) => ({ id: d.id, ...d.data(READ_OPTIONS) }))),
    onError,
  );
}

export function subscribeToRouteRun(runId, onChange, onError) {
  return onSnapshot(
    doc(db, ROUTE_RUNS_COLLECTION, runId),
    (snapshot) => onChange(snapshot.exists() ? { id: snapshot.id, ...snapshot.data(READ_OPTIONS) } : null),
    onError,
  );
}

/**
 * Creates a Planned run. Fails with a clear message if the route already has a run that date.
 * Needs a connection (transaction). Returns the new run id.
 */
export async function createRouteRun(data, user) {
  const runRef = doc(collection(db, ROUTE_RUNS_COLLECTION));
  const keyRef = doc(db, ROUTE_RUN_KEYS_COLLECTION, runKey(data.date, data.routeId));

  await runTransaction(db, async (transaction) => {
    const key = await transaction.get(keyRef);
    if (key.exists()) throw duplicateError(data);
    transaction.set(keyRef, { runId: runRef.id });
    transaction.set(runRef, {
      ...data,
      status: RUN_STATUS.PLANNED,
      createdBy: actor(user),
      createdAt: serverTimestamp(),
      updatedBy: actor(user),
      updatedAt: serverTimestamp(),
    });
  });

  return runRef.id;
}

/**
 * Changes a Planned run's route, date or vehicle (agreed 2026-12-22: anything can be edited while Planned).
 * Moves the uniqueness key when the route or date changes. Needs a connection (transaction).
 */
export async function updateRouteRun(run, data, user) {
  const runRef = doc(db, ROUTE_RUNS_COLLECTION, run.id);
  const oldKeyRef = doc(db, ROUTE_RUN_KEYS_COLLECTION, runKey(run.date, run.routeId));
  const newKeyRef = doc(db, ROUTE_RUN_KEYS_COLLECTION, runKey(data.date, data.routeId));
  const keyChanged = oldKeyRef.id !== newKeyRef.id;

  await runTransaction(db, async (transaction) => {
    const current = await transaction.get(runRef);
    if (!current.exists()) throw Object.assign(new Error('Missing run'), { userMessage: 'This run no longer exists.' });
    if (current.data().status !== RUN_STATUS.PLANNED) {
      throw Object.assign(new Error('Run not planned'), { userMessage: 'Only Planned runs can be changed.' });
    }
    if (keyChanged) {
      const newKey = await transaction.get(newKeyRef);
      if (newKey.exists() && newKey.data().runId !== run.id) throw duplicateError(data);
      transaction.delete(oldKeyRef);
      transaction.set(newKeyRef, { runId: run.id });
    }
    transaction.update(runRef, { ...data, updatedBy: actor(user), updatedAt: serverTimestamp() });
  });
}

function userError(message) {
  const error = new Error(message);
  error.userMessage = message;
  return error;
}

function orderLog(user, orderId, oldStatus, newStatus) {
  return {
    ref: doc(collection(db, ORDERS_COLLECTION, orderId, ACTIVITY_LOG)),
    data: {
      action: 'status',
      oldValue: { status: oldStatus },
      newValue: { status: newStatus },
      userId: user.id,
      userName: user.name || user.email || '',
      timestamp: serverTimestamp(),
    },
  };
}

/**
 * Dispatches a Planned run: every Assigned order on it moves to Out for Delivery (logged on each order),
 * and the run becomes Dispatched. Cancelled orders are skipped. One transaction, so it needs a connection.
 * orderIds: the ids of the orders currently on the run.
 */
export async function dispatchRouteRun(run, orderIds, user) {
  const runRef = doc(db, ROUTE_RUNS_COLLECTION, run.id);
  const orderRefs = orderIds.map((id) => doc(db, ORDERS_COLLECTION, id));

  await runTransaction(db, async (transaction) => {
    const runSnap = await transaction.get(runRef);
    if (!runSnap.exists()) throw userError('This run no longer exists.');
    if (runSnap.data().status !== RUN_STATUS.PLANNED) throw userError('This run has already been dispatched.');
    if (!runSnap.data().driverId) throw userError('Choose a driver before dispatching.');

    const orderSnaps = await Promise.all(orderRefs.map((ref) => transaction.get(ref)));
    let moved = 0;
    orderSnaps.forEach((snap, index) => {
      if (!snap.exists()) return;
      const order = snap.data();
      if (order.routeRunId !== run.id || order.status !== ORDER_STATUS.ASSIGNED) return;
      transaction.update(orderRefs[index], {
        status: ORDER_STATUS.OUT_FOR_DELIVERY,
        updatedBy: actor(user),
        updatedAt: serverTimestamp(),
      });
      const log = orderLog(user, orderRefs[index].id, ORDER_STATUS.ASSIGNED, ORDER_STATUS.OUT_FOR_DELIVERY);
      transaction.set(log.ref, log.data);
      moved += 1;
    });

    if (moved === 0) throw userError('No orders on this run are ready to dispatch.');
    transaction.update(runRef, {
      status: RUN_STATUS.DISPATCHED,
      dispatchedBy: actor(user),
      dispatchedAt: serverTimestamp(),
      updatedBy: actor(user),
      updatedAt: serverTimestamp(),
    });
  });

  return moved;
}

/** Completes a Dispatched run. Needs a connection (transaction). */
export async function completeRouteRun(run, user) {
  const runRef = doc(db, ROUTE_RUNS_COLLECTION, run.id);
  await runTransaction(db, async (transaction) => {
    const snap = await transaction.get(runRef);
    if (!snap.exists()) throw userError('This run no longer exists.');
    if (snap.data().status !== RUN_STATUS.DISPATCHED) throw userError('Only dispatched runs can be completed.');
    transaction.update(runRef, {
      status: RUN_STATUS.COMPLETED,
      completedBy: actor(user),
      completedAt: serverTimestamp(),
      updatedBy: actor(user),
      updatedAt: serverTimestamp(),
    });
  });
}
