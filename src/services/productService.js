import { collection, doc, onSnapshot, setDoc, updateDoc } from 'firebase/firestore';
import { db } from './firebase';
import { trackWrite } from './writeTracker';
import { priceOn } from '../utils/productPricing';
import { todayISO } from '../utils/dates';

export const PRODUCTS_COLLECTION = 'products';

export function subscribeToProducts(onChange, onError) {
  return onSnapshot(
    collection(db, PRODUCTS_COLLECTION),
    (snapshot) => onChange(snapshot.docs.map((d) => ({ id: d.id, ...d.data() }))),
    onError,
  );
}

// Boxes and fixed-weight bags store their fixed weight; variable bags store none.
function toProductFields({ name, packType, bagWeight, fixedWeight }) {
  const isBag = packType === 'bag';
  const hasFixedWeight = packType === 'box' || (isBag && bagWeight === 'fixed');
  return {
    name,
    packType,
    bagWeight: isBag ? (bagWeight === 'fixed' ? 'fixed' : 'variable') : null,
    fixedWeight: hasFixedWeight ? fixedWeight : null,
  };
}

// The id is created on the device, so this works offline. effectiveFrom is the start date of the first price.
export function createProduct(data, effectiveFrom = todayISO()) {
  const ref = doc(collection(db, PRODUCTS_COLLECTION));
  return trackWrite(
    setDoc(ref, {
      ...toProductFields(data),
      price: data.price,
      priceHistory: [{ price: data.price, effectiveFrom }],
      active: true,
    }),
  );
}

// priceHistory is the full history after this edit. price is kept as the price in effect today.
export function updateProduct(id, data, priceHistory) {
  return trackWrite(
    updateDoc(doc(db, PRODUCTS_COLLECTION, id), {
      ...toProductFields(data),
      price: priceOn(priceHistory, todayISO()) ?? data.price,
      priceHistory,
    }),
  );
}

export function setProductActive(id, active) {
  return trackWrite(updateDoc(doc(db, PRODUCTS_COLLECTION, id), { active: Boolean(active) }));
}
