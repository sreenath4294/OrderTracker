// Decimal rounding without floating-point surprises (e.g. 1.005 -> 1.01). Pure functions.

/**
 * Rounds to `decimals` places, half up (for positive numbers).
 * Works on the decimal text so values like 1.005 round correctly.
 */
export function roundTo(value, decimals) {
  const number = Number(value);
  if (!Number.isFinite(number)) return 0;
  const shifted = Math.round(Number(`${number.toFixed(10)}e${decimals}`));
  return Number(`${shifted}e-${decimals}`);
}

// Money in rupees, rounded to the paisa.
export function roundMoney(value) {
  return roundTo(value, 2);
}
