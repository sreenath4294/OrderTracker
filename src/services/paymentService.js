import {
  collection,
  doc,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  where,
} from 'firebase/firestore';
import { db } from './firebase';
import { ACTIVITY_LOG, ORDERS_COLLECTION } from './orderService';
import { buildPaymentFields, PAYMENTS_COLLECTION } from '../utils/payments';
import { calcPaymentSummary, ORDER_STATUS } from '../utils/orderCalc';
import { roundMoney } from '../utils/numbers';

const READ_OPTIONS = { serverTimestamps: 'estimate' };

function actor(user) {
  return { uid: user.id, name: user.name || user.email || '' };
}

function userError(message) {
  const error = new Error(message);
  error.userMessage = message;
  return error;
}

function listen(q, onChange, onError) {
  return onSnapshot(
    q,
    (snapshot) => onChange(snapshot.docs.map((d) => ({ id: d.id, ...d.data(READ_OPTIONS) }))),
    onError,
  );
}

export function subscribeToPayments(onChange, onError) {
  return listen(collection(db, PAYMENTS_COLLECTION), onChange, onError);
}

export function subscribeToPaymentsForOrder(orderId, onChange, onError) {
  return listen(query(collection(db, PAYMENTS_COLLECTION), where('orderId', '==', orderId)), onChange, onError);
}

export function subscribeToPaymentsForCustomer(customerId, onChange, onError) {
  return listen(query(collection(db, PAYMENTS_COLLECTION), where('customerId', '==', customerId)), onChange, onError);
}

/**
 * Records money received on an order. In one transaction: the payment is created, the order's
 * amountPaid, balance and payment status are updated, and a payment entry is added to the activity log.
 * Payments are create-only. Needs a connection.
 * input: { amount, mode, date, notes } from validatePayment.
 */
export async function recordPayment(order, input, user) {
  const orderRef = doc(db, ORDERS_COLLECTION, order.id);
  const paymentRef = doc(collection(db, PAYMENTS_COLLECTION));
  const logRef = doc(collection(db, ORDERS_COLLECTION, order.id, ACTIVITY_LOG));

  await runTransaction(db, async (transaction) => {
    const snap = await transaction.get(orderRef);
    if (!snap.exists()) throw userError('This order no longer exists.');
    const current = snap.data();
    if (current.status === ORDER_STATUS.CANCELLED) throw userError('Cancelled orders cannot take payments.');

    const paid = roundMoney((Number(current.amountPaid) || 0) + input.amount);
    transaction.update(orderRef, {
      ...calcPaymentSummary(current.totalAmount, paid),
      updatedBy: actor(user),
      updatedAt: serverTimestamp(),
    });
    transaction.set(paymentRef, {
      ...buildPaymentFields({
        orderId: order.id,
        customerId: current.customerId,
        customerName: current.customerName,
        amount: input.amount,
        mode: input.mode,
        date: input.date,
        notes: input.notes,
      }),
      recordedBy: actor(user),
      createdAt: serverTimestamp(),
    });
    transaction.set(logRef, {
      action: 'payment',
      oldValue: null,
      newValue: { amount: input.amount, mode: input.mode, date: input.date, notes: input.notes, automatic: false },
      userId: user.id,
      userName: user.name || user.email || '',
      timestamp: serverTimestamp(),
    });
  });

  return paymentRef.id;
}
