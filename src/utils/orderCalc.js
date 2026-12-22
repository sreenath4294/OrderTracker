// Order calculations. Pure functions with unit tests (orderCalc.test.js).
//
// Rounding rule (agreed 2026-12-22): line weights and line totals keep full precision;
// only the order total is rounded, to the paisa.

import { roundMoney, roundTo } from './numbers';

export const ORDER_STATUS = Object.freeze({
  NEW: 'New',
  ASSIGNED: 'Assigned',
  OUT_FOR_DELIVERY: 'Out for Delivery',
  DELIVERED: 'Delivered',
  CANCELLED: 'Cancelled',
});

export const ORDER_STATUS_LIST = Object.freeze(Object.values(ORDER_STATUS));

export const PAYMENT_STATUS = Object.freeze({
  UNPAID: 'Unpaid',
  PARTLY_PAID: 'Partly Paid',
  PAID: 'Paid',
});

// Removes floating-point noise only. Inputs have at most 2 decimals, so line weights are exact
// at 2 decimals and line totals exact at 4; rounding there changes nothing real.
const cleanWeight = (value) => roundTo(value, 2);
const cleanAmount = (value) => roundTo(value, 4);

/**
 * One order line.
 * Box and fixed-weight bag: weightPerUnit is the fixed weight; lineTotal = quantity × price per unit.
 * Weighed bag: weightPerUnit is entered per bag; lineTotal = lineWeight × price per kg.
 */
export function calcLine({ packType, weighing, quantity, weightPerUnit, unitPrice }) {
  const qty = Number(quantity) || 0;
  const weight = Number(weightPerUnit) || 0;
  const price = Number(unitPrice) || 0;

  const lineWeight = cleanWeight(qty * weight);
  // Priced per kg only for weighed bags; boxes and fixed-weight bags are priced per unit.
  const perKg = packType === 'bag' && weighing !== 'fixed';
  const lineTotal = perKg ? cleanAmount(lineWeight * price) : cleanAmount(qty * price);
  return { lineWeight, lineTotal };
}

/** Order totals from line items. taxAmount is a placeholder (always 0 for now). */
export function calcOrderTotals(items, taxAmount = 0) {
  const totals = items.reduce(
    (sum, item) => {
      const { lineWeight, lineTotal } = calcLine(item);
      return { weight: sum.weight + lineWeight, amount: sum.amount + lineTotal };
    },
    { weight: 0, amount: 0 },
  );
  return {
    totalWeight: cleanWeight(totals.weight),
    totalAmount: roundMoney(totals.amount + (Number(taxAmount) || 0)),
  };
}

/** Balance and payment status from the order total and what has been paid. */
export function calcPaymentSummary(totalAmount, amountPaid = 0) {
  const paid = roundMoney(amountPaid);
  const balanceDue = roundMoney(totalAmount - paid);
  let paymentStatus = PAYMENT_STATUS.PARTLY_PAID;
  if (paid <= 0) paymentStatus = PAYMENT_STATUS.UNPAID;
  else if (balanceDue <= 0) paymentStatus = PAYMENT_STATUS.PAID;
  return { amountPaid: paid, balanceDue, paymentStatus };
}

// 1 -> "ORD-0001", 12345 -> "ORD-12345"
export function formatOrderNumber(sequence) {
  return `ORD-${String(sequence).padStart(4, '0')}`;
}

export const PAYMENT_STATUS_LIST = Object.freeze(Object.values(PAYMENT_STATUS));

export function canEditOrder(order) {
  return order.status !== ORDER_STATUS.CANCELLED;
}

// Agreed 2026-12-22: an order can be cancelled at any status, even after delivery.
export function canCancelOrder(order) {
  return order.status !== ORDER_STATUS.CANCELLED;
}

export const MAX_CANCEL_REASON = 300;

export function validateCancelReason(reason) {
  const text = String(reason ?? '').trim();
  if (!text) return 'Enter why the order is being cancelled.';
  if (text.length > MAX_CANCEL_REASON) return `Keep the reason to ${MAX_CANCEL_REASON} characters or fewer.`;
  return '';
}

// Manual status change (office and admin). Cancelling uses its own flow.
export function validateStatusChange(current, next, reason) {
  if (!ORDER_STATUS_LIST.includes(next)) return 'Choose a status.';
  if (next === ORDER_STATUS.CANCELLED) return 'Use Cancel order to cancel an order.';
  if (next === current) return 'The order already has this status.';
  const text = String(reason ?? '').trim();
  if (!text) return 'Enter a reason for the change.';
  if (text.length > MAX_CANCEL_REASON) return `Keep the reason to ${MAX_CANCEL_REASON} characters or fewer.`;
  return '';
}
