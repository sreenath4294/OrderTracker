// Product pricing: price history ("with effect from"), current price, and unit labels. Pure functions.
//
// A product's price changes are kept as a history: [{ price, effectiveFrom: 'YYYY-MM-DD' }].
// An order's price is copied when the order is created, so orders created before a new price
// keep the old price, and orders created on or after its effective date get the new one.

import { formatWeight, formatCurrencyPrecise } from './format';
import { isValidISODate, todayISO } from './dates';

export const BEGINNING = '1900-01-01';

// Products saved before price history existed have only `price`; treat it as in effect since forever.
export function priceHistoryOf(product) {
  const stored = Array.isArray(product.priceHistory) ? product.priceHistory : [];
  const history = stored.length > 0 ? stored : [{ price: Number(product.price) || 0, effectiveFrom: BEGINNING }];
  return [...history].sort((a, b) => String(a.effectiveFrom).localeCompare(String(b.effectiveFrom)));
}

// The price in effect on a date: the latest entry starting on or before it. null when none.
export function priceOn(history, date) {
  let price = null;
  history.forEach((entry) => {
    if (entry.effectiveFrom <= date) price = entry.price;
  });
  return price;
}

export function currentPrice(product, date = todayISO()) {
  const price = priceOn(priceHistoryOf(product), date);
  return price ?? Number(product.price) ?? 0;
}

// Adds (or replaces, when a price already starts that day) a price from a date.
export function withScheduledPrice(history, price, effectiveFrom) {
  return [...history.filter((entry) => entry.effectiveFrom !== effectiveFrom), { price, effectiveFrom }].sort((a, b) =>
    a.effectiveFrom.localeCompare(b.effectiveFrom),
  );
}

// Prices that start after today.
export function upcomingPrices(history, date = todayISO()) {
  return history.filter((entry) => entry.effectiveFrom > date);
}

// A new price can start today or later. Earlier dates would rewrite what past orders were billed.
export function validateEffectiveFrom(value, today = todayISO()) {
  if (!isValidISODate(value)) return 'Choose the date the new price starts.';
  if (value < today) return 'The new price cannot start in the past.';
  return '';
}

// 'box', 'bag' (fixed weight per bag) or 'kg' (weighed)
export function priceUnitSuffix(packType, weighing) {
  if (packType === 'box') return 'box';
  if (weighing === 'fixed') return 'bag';
  return 'kg';
}

export function priceUnitText(packType, bagWeight) {
  return `per ${priceUnitSuffix(packType, bagWeight)}`;
}

export function describeProduct(product) {
  if (product.packType === 'box') return `Box · ${formatWeight(product.fixedWeight)} each`;
  if (product.bagWeight === 'fixed') return `Bag · ${formatWeight(product.fixedWeight)} each`;
  return 'Bag · weight entered per order';
}

// One line on an order: "2 bags × 1.00 kg @ ₹90.00/bag".
export function lineDescription(item) {
  const suffix = priceUnitSuffix(item.packType, item.weighing);
  const noun = item.packType === 'box' ? 'box' : 'bag';
  const plural = item.quantity === 1 ? '' : item.packType === 'box' ? 'es' : 's';
  return `${item.quantity} ${noun}${plural} × ${formatWeight(item.weightPerUnit)} @ ${formatCurrencyPrecise(item.unitPrice)}/${suffix}`;
}
