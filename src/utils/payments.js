// Payments: validation, automatic payments for Paid orders, filters and customer account totals.
// Pure functions (no Firebase). Agreed 2026-12-22.

import { isValidISODate } from './dates';
import { roundMoney } from './numbers';
import { parsePositiveDecimal } from './validation';
import { findItem, PAID_MODE_ID } from './settingsLists';
import { PAYMENT_STATUS } from './orderCalc';

export const PAYMENTS_COLLECTION = 'payments';
export const MAX_PAYMENT_NOTE = 300;
const CANCELLED = 'Cancelled';

const AMOUNT_MESSAGES = {
  required: 'Enter the amount received.',
  invalid: 'Enter a number, like 400 or 400.50.',
  decimals: 'Use at most 2 decimal places.',
  notPositive: 'Must be more than 0.',
};

// Amount still to be covered on an order.
export function automaticPaymentAmount(totalAmount, alreadyPaid = 0) {
  return Math.max(0, roundMoney(Number(totalAmount) - (Number(alreadyPaid) || 0)));
}

// Saving an order as Paid records its uncovered balance as a payment.
export function needsAutoPayment(data, order) {
  return data.paymentMode === PAID_MODE_ID && automaticPaymentAmount(data.totalAmount, order?.amountPaid ?? 0) > 0;
}

export function buildPaymentFields({ orderId, customerId, customerName, amount, mode, date, notes = '', automatic = false }) {
  return { orderId, customerId, customerName, amount, mode, date, notes: notes || '', automatic };
}

/**
 * Validates the Record payment form.
 * overBy is how much the amount exceeds what is due (0 when it does not). The screen asks to confirm it.
 */
export function validatePayment(values, { balanceDue = 0, paymentModes = [] } = {}) {
  const errors = {};
  let amount = 0;

  const parsed = parsePositiveDecimal(values.amount);
  if (parsed.error) errors.amount = AMOUNT_MESSAGES[parsed.error];
  else amount = parsed.value;

  const mode = findItem(paymentModes, values.mode);
  if (!mode || mode.active === false) errors.mode = 'Choose a payment mode.';

  if (!isValidISODate(values.date)) errors.date = 'Choose a valid date.';

  const notes = String(values.notes ?? '').trim();
  if (notes.length > MAX_PAYMENT_NOTE) errors.notes = `Keep notes to ${MAX_PAYMENT_NOTE} characters or fewer.`;

  const overBy = errors.amount ? 0 : Math.max(0, roundMoney(amount - Math.max(Number(balanceDue) || 0, 0)));
  return { errors, overBy, data: { amount, mode: values.mode, date: values.date, notes } };
}

export const PAYMENT_FILTER_KEYS = Object.freeze(['date', 'mode', 'customer']);

export function parsePaymentFilters(params, modeIds = []) {
  const date = params.get('date') ?? '';
  const mode = params.get('mode') ?? '';
  return {
    date: isValidISODate(date) ? date : '',
    mode: modeIds.includes(mode) ? mode : '',
    customer: params.get('customer') ?? '',
  };
}

export function filterPayments(payments, filters) {
  return payments.filter(
    (p) =>
      (!filters.date || p.date === filters.date) &&
      (!filters.mode || p.mode === filters.mode) &&
      (!filters.customer || p.customerId === filters.customer),
  );
}

// Latest payment date first.
export function sortPayments(payments) {
  return [...payments].sort((a, b) => String(b.date ?? '').localeCompare(String(a.date ?? '')));
}

export function sumAmount(payments) {
  return roundMoney(payments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0));
}

/**
 * A customer's account. Cancelled orders are left out of billing; money already paid on them is shown
 * separately (refunds are out of scope). Net position: outstanding when the customer owes money,
 * credit when they have paid more than they were billed.
 */
export function calcCustomerAccount(orders, payments) {
  const cancelledIds = new Set(orders.filter((o) => o.status === CANCELLED).map((o) => o.id));
  const billed = roundMoney(
    orders.filter((o) => o.status !== CANCELLED).reduce((sum, o) => sum + (Number(o.totalAmount) || 0), 0),
  );
  const paid = sumAmount(payments.filter((p) => !cancelledIds.has(p.orderId)));
  const paidOnCancelled = sumAmount(payments.filter((p) => cancelledIds.has(p.orderId)));
  const net = roundMoney(billed - paid);
  return {
    billed,
    paid,
    paidOnCancelled,
    outstanding: Math.max(0, net),
    credit: Math.max(0, roundMoney(-net)),
  };
}

// Payments page: orders grouped by payment status (Paid, Partly paid, Unpaid). Cancelled orders are left out.
export const PAYMENT_SECTIONS = Object.freeze([
  { key: PAYMENT_STATUS.PAID, label: 'Paid' },
  { key: PAYMENT_STATUS.PARTLY_PAID, label: 'Partly paid' },
  { key: PAYMENT_STATUS.UNPAID, label: 'Unpaid' },
]);

export function groupOrdersByPaymentStatus(orders, filters) {
  const visible = orders.filter(
    (o) =>
      o.status !== CANCELLED &&
      (!filters.date || o.deliveryDate === filters.date) &&
      (!filters.mode || o.paymentMode === filters.mode) &&
      (!filters.customer || o.customerId === filters.customer),
  );
  return PAYMENT_SECTIONS.map((section) => {
    const list = visible
      .filter((o) => o.paymentStatus === section.key)
      .sort((a, b) => String(b.deliveryDate ?? '').localeCompare(String(a.deliveryDate ?? '')));
    const balance = roundMoney(list.reduce((sum, o) => sum + Math.max(Number(o.balanceDue) || 0, 0), 0));
    return { ...section, orders: list, balance };
  });
}
