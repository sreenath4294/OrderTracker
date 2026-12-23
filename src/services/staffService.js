import { collection, doc, onSnapshot, runTransaction, updateDoc } from 'firebase/firestore';
import { deleteApp, initializeApp } from 'firebase/app';
import { createUserWithEmailAndPassword, inMemoryPersistence, initializeAuth, signOut } from 'firebase/auth';
import { db } from './firebase';
import { firebaseConfig } from './firebaseConfig';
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
 * Creates a staff login (email and temporary password) without signing out the admin.
 *
 * It uses a second, temporary Firebase connection that keeps its session in memory only, so nothing
 * is left signed in on this device. Returns the new user's UID. Needs a connection.
 *
 * ===== CLOUD FUNCTION PLACEHOLDER =====
 * For production this can move to a callable Cloud Function (Admin SDK), which also writes the
 * users/{uid} profile in the same step. That needs the Blaze billing plan. Replace this function
 * and createStaffProfile together.
 * ======================================
 */
export async function createStaffLogin(email, temporaryPassword) {
  const app = initializeApp(firebaseConfig, `staff-login-${Date.now()}`);
  try {
    const auth = initializeAuth(app, { persistence: inMemoryPersistence });
    const credential = await createUserWithEmailAndPassword(auth, email.trim(), temporaryPassword);
    const uid = credential.user.uid;
    await signOut(auth);
    return uid;
  } finally {
    await deleteApp(app);
  }
}

/**
 * Creates the staff profile for a login. Runs as a transaction (needs a connection) so an
 * existing profile is never overwritten. Only admins can write this (Security Rules, step 9).
 */
export async function createStaffProfile({ uid, name, email, phone, role }) {
  const ref = doc(db, USERS_COLLECTION, uid);
  await runTransaction(db, async (transaction) => {
    const existing = await transaction.get(ref);
    if (existing.exists()) {
      const error = new Error('Profile exists');
      error.userMessage = 'A staff profile already exists for this login.';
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
