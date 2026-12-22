// Display formatting for money and weight. Pure functions.

const currencyFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

// Up to 4 decimals, for line totals, which keep full precision (only order totals are rounded).
const preciseCurrencyFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 4,
});

const weightFormatter = new Intl.NumberFormat('en-IN', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function toNumber(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

// 123456.5 -> "₹1,23,456.50"
export function formatCurrency(amount) {
  return currencyFormatter.format(toNumber(amount));
}

// 1234.5 -> "1,234.50 kg"
export function formatWeight(kg) {
  return `${weightFormatter.format(toNumber(kg))} kg`;
}

// 1321.875 -> "₹1,321.875"; 900 -> "₹900.00"
export function formatCurrencyPrecise(amount) {
  return preciseCurrencyFormatter.format(toNumber(amount));
}
