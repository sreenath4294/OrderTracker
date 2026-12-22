import { collection, doc, onSnapshot, setDoc, updateDoc } from 'firebase/firestore';
import { db } from './firebase';
import { trackWrite } from './writeTracker';

// Route masters: reusable delivery areas. Daily route runs are a separate collection (step 6).
export const ROUTES_COLLECTION = 'routes';

export function subscribeToRoutes(onChange, onError) {
  return onSnapshot(
    collection(db, ROUTES_COLLECTION),
    (snapshot) => onChange(snapshot.docs.map((d) => ({ id: d.id, ...d.data() }))),
    onError,
  );
}

function toRouteFields({ name, notes }) {
  return { name, notes: notes || '' };
}

export function createRoute(data) {
  const ref = doc(collection(db, ROUTES_COLLECTION));
  return trackWrite(setDoc(ref, { ...toRouteFields(data), active: true }));
}

export function updateRoute(id, data) {
  return trackWrite(updateDoc(doc(db, ROUTES_COLLECTION, id), toRouteFields(data)));
}

export function setRouteActive(id, active) {
  return trackWrite(updateDoc(doc(db, ROUTES_COLLECTION, id), { active: Boolean(active) }));
}
