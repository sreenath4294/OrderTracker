// Order form: building lines, validating, and turning the form into order data. Pure functions.

import { calcLine, calcOrderTotals } from './orderCalc';
import { findItem } from './settingsLists';
import { isValidISODate } from './dates';
import { parsePositiveDecimal } from './validation';

let lineCounter = 0;

// A blank line. `key` is only used by the form, never saved.
export function emptyLine() {
  lineCounter += 1;
  return {
    key: `line-${Date.now()}-${lineCounter}`,
    productId: '',
    productName: '',
    packType: '',
    quantity: '',
    weighing: '',
    weightPerUnit: '',
    unitPrice: '',
  };
}

/**
 * Fills a line from the chosen product.
 * Box: weight locked to the product's fixed weight. Bag: weight per bag is entered by the user.
 * Price is copied from the product and can then be edited.
 */
export function applyProductToLine(line, product) {
  const isBox = product.packType === 'box';
  const weighing = product.packType === 'bag' ? (product.bagWeight === 'fixed' ? 'fixed' : 'variable') : '';
  const fixed = isBox || weighing === 'fixed';
  return {
    ...line,
    productId: product.id,
    productName: product.name,
    packType: product.packType,
    weighing,
    weightPerUnit: fixed ? String(product.fixedWeight ?? '') : '',
    unitPrice: String(product.price ?? ''),
  };
}

export function emptyOrderForm(deliveryDate) {
  return { customerId: '', deliveryDate, paymentMode: '', notes: '', lines: [emptyLine()] };
}

export function orderToFormValues(order) {
  return {
    customerId: order.customerId ?? '',
    deliveryDate: order.deliveryDate ?? '',
    paymentMode: order.paymentMode ?? '',
    notes: order.notes ?? '',
    lines: (order.items ?? []).map((item) => ({
      ...emptyLine(),
      productId: item.productId,
      productName: item.productName,
      packType: item.packType,
      weighing: item.weighing ?? '',
      quantity: String(item.quantity ?? ''),
      weightPerUnit: String(item.weightPerUnit ?? ''),
      unitPrice: String(item.unitPrice ?? ''),
    })),
  };
}

// Lenient numbers for the live totals while the user is still typing.
function lenientLine(line) {
  return {
    packType: line.packType,
    weighing: line.weighing,
    quantity: Number.parseInt(line.quantity, 10) || 0,
    weightPerUnit: Number(String(line.weightPerUnit).replace(/,/g, '')) || 0,
    unitPrice: Number(String(line.unitPrice).replace(/,/g, '')) || 0,
  };
}

export function previewLine(line) {
  return calcLine(lenientLine(line));
}

export function previewTotals(lines) {
  return calcOrderTotals(lines.filter((line) => line.productId).map(lenientLine));
}

function parseQuantity(raw) {
  const text = String(raw ?? '').trim();
  if (!text) return { error: 'Enter how many.' };
  if (!/^\d+$/.test(text)) return { error: 'Use a whole number.' };
  const value = Number(text);
  if (value < 1) return { error: 'Must be at least 1.' };
  return { value };
}

const DECIMAL_MESSAGES = {
  invalid: 'Enter a number.',
  decimals: 'Use at most 2 decimal places.',
  notPositive: 'Must be more than 0.',
};

/**
 * Validates the order form.
 * context: { customers, products, paymentModes, original } where original is the saved order when editing
 * (its customer, products and payment mode stay allowed even if since deactivated).
 * Returns { errors, lineErrors, data }.
 */
export function validateOrderForm(values, { customers = [], products = [], paymentModes = [], original = null } = {}) {
  const errors = {};
  const lineErrors = {};

  const customer = customers.find((c) => c.id === values.customerId);
  const customerAllowed = customer && (customer.active !== false || customer.id === original?.customerId);
  if (!values.customerId) errors.customerId = 'Choose a customer.';
  else if (!customerAllowed) errors.customerId = 'This customer is not available. Choose another.';

  if (!values.deliveryDate) errors.deliveryDate = 'Choose a delivery date.';
  else if (!isValidISODate(values.deliveryDate)) errors.deliveryDate = 'Enter a valid date.';

  const mode = findItem(paymentModes, values.paymentMode);
  const modeAllowed = mode && (mode.active || mode.id === original?.paymentMode);
  if (!modeAllowed) errors.paymentMode = 'Choose a payment mode.';

  const notes = String(values.notes ?? '').trim();
  if (notes.length > 500) errors.notes = 'Keep notes to 500 characters or fewer.';

  const originalProductIds = new Set((original?.items ?? []).map((item) => item.productId));
  const items = [];

  if (!values.lines || values.lines.length === 0) errors.lines = 'Add at least one product.';

  (values.lines ?? []).forEach((line) => {
    const lineError = {};
    const product = products.find((p) => p.id === line.productId);
    const productAllowed = product && (product.active !== false || originalProductIds.has(product.id));

    if (!line.productId) lineError.productId = 'Choose a product.';
    else if (!productAllowed) lineError.productId = 'This product is not available. Choose another.';

    const quantity = parseQuantity(line.quantity);
    if (quantity.error) lineError.quantity = quantity.error;

    const fixed = line.packType === 'box' || line.weighing === 'fixed';
    let weightPerUnit = Number(line.weightPerUnit);
    if (line.packType === 'bag' && !fixed) {
      const parsed = parsePositiveDecimal(line.weightPerUnit);
      if (parsed.error) {
        lineError.weightPerUnit = parsed.error === 'required' ? 'Enter the weight of one bag.' : DECIMAL_MESSAGES[parsed.error];
      } else {
        weightPerUnit = parsed.value;
      }
    } else if (fixed && !(weightPerUnit > 0)) {
      lineError.weightPerUnit = 'This product has no fixed weight. Fix it in Products.';
    }

    const price = parsePositiveDecimal(line.unitPrice);
    if (price.error) lineError.unitPrice = price.error === 'required' ? 'Enter a price.' : DECIMAL_MESSAGES[price.error];

    if (Object.keys(lineError).length > 0) {
      lineErrors[line.key] = lineError;
      return;
    }

    const item = {
      productId: line.productId,
      productName: line.productName,
      packType: line.packType,
      weighing: line.packType === 'bag' ? (fixed ? 'fixed' : 'variable') : null,
      quantity: quantity.value,
      weightPerUnit,
      unitPrice: price.value,
    };
    items.push({ ...item, ...calcLine(item) });
  });

  const taxAmount = 0; // Placeholder: tax is out of scope for now.
  const { totalWeight, totalAmount } = calcOrderTotals(items, taxAmount);

  return {
    errors,
    lineErrors,
    data: {
      customerId: values.customerId,
      customerName: customer?.name ?? '',
      deliveryDate: values.deliveryDate,
      paymentMode: values.paymentMode,
      notes,
      items,
      totalWeight,
      taxAmount,
      totalAmount,
    },
  };
}

export function orderFormHasErrors({ errors, lineErrors }) {
  return Object.keys(errors).length > 0 || Object.keys(lineErrors).length > 0;
}

const TRACKED_FIELDS = [
  'customerId',
  'customerName',
  'deliveryDate',
  'paymentMode',
  'notes',
  'items',
  'totalWeight',
  'totalAmount',
];

/**
 * The fields that changed between the saved order and the edited data,
 * as { oldValue, newValue } for the activity log. Both are null when nothing changed.
 */
export function diffOrder(before, after) {
  const oldValue = {};
  const newValue = {};
  TRACKED_FIELDS.forEach((field) => {
    const was = before[field] ?? null;
    const now = after[field] ?? null;
    if (JSON.stringify(was) !== JSON.stringify(now)) {
      oldValue[field] = was;
      newValue[field] = now;
    }
  });
  return Object.keys(newValue).length > 0 ? { oldValue, newValue } : { oldValue: null, newValue: null };
}
