import { collection, doc, onSnapshot, setDoc, updateDoc } from 'firebase/firestore';
import { db } from './firebase';
import { trackWrite } from './writeTracker';

export const PRODUCTS_COLLECTION = 'products';

export function subscribeToProducts(onChange, onError) {
  return onSnapshot(
    collection(db, PRODUCTS_COLLECTION),
    (snapshot) => onChange(snapshot.docs.map((d) => ({ id: d.id, ...d.data() }))),
    onError,
  );
}

function toProductFields({ name, packType, fixedWeight, price }) {
  return {
    name,
    packType,
    fixedWeight: packType === 'box' ? fixedWeight : null,
    price,
  };
}

// The id is created on the device, so this works offline. Returns the tracked write promise.
export function createProduct(data) {
  const ref = doc(collection(db, PRODUCTS_COLLECTION));
  return trackWrite(setDoc(ref, { ...toProductFields(data), active: true }));
}

export function updateProduct(id, data) {
  return trackWrite(updateDoc(doc(db, PRODUCTS_COLLECTION, id), toProductFields(data)));
}

export function setProductActive(id, active) {
  return trackWrite(updateDoc(doc(db, PRODUCTS_COLLECTION, id), { active: Boolean(active) }));
}
