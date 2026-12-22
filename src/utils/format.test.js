import { describe, expect, it } from 'vitest';
import { formatCurrency, formatCurrencyPrecise, formatWeight } from './format';

describe('formatCurrency', () => {
  it('uses the rupee sign, Indian grouping and two decimals', () => {
    expect(formatCurrency(123456.5)).toBe('₹1,23,456.50');
    expect(formatCurrency(0)).toBe('₹0.00');
    expect(formatCurrency(99.999)).toBe('₹100.00');
  });

  it('treats missing or invalid values as zero', () => {
    expect(formatCurrency(undefined)).toBe('₹0.00');
    expect(formatCurrency('abc')).toBe('₹0.00');
  });
});

describe('formatWeight', () => {
  it('shows kilograms with two decimals', () => {
    expect(formatWeight(5)).toBe('5.00 kg');
    expect(formatWeight(1234.5)).toBe('1,234.50 kg');
  });

  it('treats missing values as zero', () => {
    expect(formatWeight(null)).toBe('0.00 kg');
  });
});

describe('formatCurrencyPrecise', () => {
  it('shows full-precision line totals up to 4 decimals', () => {
    expect(formatCurrencyPrecise(1321.875)).toBe('₹1,321.875');
    expect(formatCurrencyPrecise(900)).toBe('₹900.00');
  });
});
