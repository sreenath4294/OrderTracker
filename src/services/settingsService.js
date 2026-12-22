import { collection, doc, onSnapshot, runTransaction } from 'firebase/firestore';
import { db } from './firebase';
import { SETTINGS_LISTS } from '../utils/settingsLists';

export const SETTINGS_COLLECTION = 'settings';

/**
 * Listens to all settings lists. Calls onChange with
 * { customerTypes: [...], billingTypes: [...], paymentModes: [...] }.
 */
export function subscribeToSettings(onChange, onError) {
  return onSnapshot(
    collection(db, SETTINGS_COLLECTION),
    (snapshot) => {
      const lists = Object.fromEntries(SETTINGS_LISTS.map((list) => [list.key, []]));
      snapshot.forEach((docSnap) => {
        if (docSnap.id in lists) lists[docSnap.id] = docSnap.data().items ?? [];
      });
      onChange(lists);
    },
    onError,
  );
}

/**
 * Creates any missing settings list with the spec's defaults.
 * Safe to run many times: existing lists are never overwritten.
 * Needs a connection (transactions do not run offline).
 */
export async function ensureSettingsSeeded() {
  await runTransaction(db, async (transaction) => {
    const refs = SETTINGS_LISTS.map((list) => doc(db, SETTINGS_COLLECTION, list.key));
    const snapshots = await Promise.all(refs.map((ref) => transaction.get(ref)));
    snapshots.forEach((snapshot, index) => {
      if (!snapshot.exists()) {
        transaction.set(refs[index], { items: SETTINGS_LISTS[index].defaults });
      }
    });
  });
}

/**
 * Changes one list inside a transaction, so two admins editing at once
 * cannot overwrite each other. `change` is a pure function (items) => { items, error }.
 * Throws an Error with userMessage when the change is not valid.
 */
export async function updateSettingsList(key, change) {
  const ref = doc(db, SETTINGS_COLLECTION, key);
  await runTransaction(db, async (transaction) => {
    const snapshot = await transaction.get(ref);
    const items = snapshot.exists() ? snapshot.data().items ?? [] : [];
    const result = change(items);
    if (result.error) {
      const error = new Error(result.error);
      error.userMessage = result.error;
      throw error;
    }
    transaction.set(ref, { items: result.items });
  });
}
