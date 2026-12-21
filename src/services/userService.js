import { doc, onSnapshot } from 'firebase/firestore';
import { db } from './firebase';

export const USERS_COLLECTION = 'users';

/**
 * Listens to a staff profile document (users/{uid}).
 * Calls onChange with { exists, fromCache, data } on every change, so a
 * deactivation by an admin takes effect immediately on the user's device.
 * Returns an unsubscribe function.
 */
export function subscribeToUserProfile(uid, onChange, onError) {
  return onSnapshot(
    doc(db, USERS_COLLECTION, uid),
    (snapshot) => {
      onChange({
        exists: snapshot.exists(),
        fromCache: snapshot.metadata.fromCache,
        data: snapshot.exists() ? snapshot.data() : null,
      });
    },
    onError,
  );
}
