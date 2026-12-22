import { collection, doc, onSnapshot, runTransaction, serverTimestamp } from 'firebase/firestore';
import { db } from './firebase';
import { RUN_STATUS, runKey } from '../utils/routeRuns';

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
