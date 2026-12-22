import { collection, doc, onSnapshot, setDoc, updateDoc } from 'firebase/firestore';
import { db } from './firebase';
import { trackWrite } from './writeTracker';

export const VEHICLES_COLLECTION = 'vehicles';

export function subscribeToVehicles(onChange, onError) {
  return onSnapshot(
    collection(db, VEHICLES_COLLECTION),
    (snapshot) => onChange(snapshot.docs.map((d) => ({ id: d.id, ...d.data() }))),
    onError,
  );
}

function toVehicleFields({ name, number, payloadKg }) {
  return { name, number: number || '', payloadKg };
}

export function createVehicle(data) {
  const ref = doc(collection(db, VEHICLES_COLLECTION));
  return trackWrite(setDoc(ref, { ...toVehicleFields(data), active: true }));
}

export function updateVehicle(id, data) {
  return trackWrite(updateDoc(doc(db, VEHICLES_COLLECTION, id), toVehicleFields(data)));
}

export function setVehicleActive(id, active) {
  return trackWrite(updateDoc(doc(db, VEHICLES_COLLECTION, id), { active: Boolean(active) }));
}
