import { collection, doc, onSnapshot, setDoc, updateDoc } from 'firebase/firestore';
import { db } from './firebase';
import { trackWrite } from './writeTracker';

export const CUSTOMERS_COLLECTION = 'customers';

export function subscribeToCustomers(onChange, onError) {
  return onSnapshot(
    collection(db, CUSTOMERS_COLLECTION),
    (snapshot) => onChange(snapshot.docs.map((d) => ({ id: d.id, ...d.data() }))),
    onError,
  );
}

// customerType, billingType and paymentType hold settings item ids.
function toCustomerFields({ name, location, customerType, billingType, paymentType, phone }) {
  return { name, location, customerType, billingType, paymentType, phone: phone || '' };
}

// The id is created on the device, so this works offline. Returns the tracked write promise.
export function createCustomer(data) {
  const ref = doc(collection(db, CUSTOMERS_COLLECTION));
  return trackWrite(setDoc(ref, { ...toCustomerFields(data), active: true }));
}

export function updateCustomer(id, data) {
  return trackWrite(updateDoc(doc(db, CUSTOMERS_COLLECTION, id), toCustomerFields(data)));
}

export function setCustomerActive(id, active) {
  return trackWrite(updateDoc(doc(db, CUSTOMERS_COLLECTION, id), { active: Boolean(active) }));
}
