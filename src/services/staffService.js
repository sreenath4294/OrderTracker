import { collection, doc, onSnapshot, runTransaction, updateDoc } from 'firebase/firestore';
import { db } from './firebase';
import { USERS_COLLECTION } from './userService';
import { trackWrite } from './writeTracker';

// Staff profiles live in users/{uid}, where uid is the Firebase Auth user's UID.

export function subscribeToStaff(onChange, onError) {
  return onSnapshot(
    collection(db, USERS_COLLECTION),
    (snapshot) => onChange(snapshot.docs.map((d) => ({ id: d.id, ...d.data() }))),
    onError,
  );
}

/**
 * Creates the staff profile for an Auth account that already exists.
 *
 * TEST VERSION: the admin first creates the login in Firebase console >
 * Security > Authentication > Users, then pastes its UID into the app.
 *
 * ===== CLOUD FUNCTION PLACEHOLDER =====
 * In production, replace this with a callable Cloud Function, for example
 *   createStaffAccount({ email, password, name, phone, role })
 * that creates the Auth user with the Admin SDK and writes this document
 * in one step, so admins no longer need the Firebase console.
 * ======================================
 *
 * Runs as a transaction (needs a connection) so an existing profile is never overwritten.
 */
export async function createStaffProfile({ uid, name, email, phone, role }) {
  const ref = doc(db, USERS_COLLECTION, uid);
  await runTransaction(db, async (transaction) => {
    const existing = await transaction.get(ref);
    if (existing.exists()) {
      const error = new Error('Profile exists');
      error.userMessage = 'A staff profile already exists for this UID.';
      throw error;
    }
    transaction.set(ref, { name, email, phone: phone || '', role, active: true });
  });
}

export function updateStaffProfile(uid, { name, email, phone, role }) {
  return trackWrite(updateDoc(doc(db, USERS_COLLECTION, uid), { name, email, phone: phone || '', role }));
}

// Name, email and phone only: used when an admin edits their own profile.
export function updateStaffDetails(uid, { name, email, phone }) {
  return trackWrite(updateDoc(doc(db, USERS_COLLECTION, uid), { name, email, phone: phone || '' }));
}

export function setStaffActive(uid, active) {
  return trackWrite(updateDoc(doc(db, USERS_COLLECTION, uid), { active: Boolean(active) }));
}
