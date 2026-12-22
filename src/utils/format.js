// Display formatting for money and weight. Pure functions.

const currencyFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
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
