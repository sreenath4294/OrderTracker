import { describe, expect, it } from 'vitest';
import { formatDate, isValidISODate, todayISO } from './dates';

describe('dates', () => {
  it('gives today as YYYY-MM-DD in local time', () => {
    expect(todayISO(new Date(2026, 11, 5, 23, 30))).toBe('2026-12-05');
  });

  it('validates real calendar dates', () => {
    expect(isValidISODate('2026-12-22')).toBe(true);
    expect(isValidISODate('2026-02-30')).toBe(false);
    expect(isValidISODate('22/12/2026')).toBe(false);
    expect(isValidISODate('')).toBe(false);
  });

  it('formats dates for display', () => {
    expect(formatDate('2026-12-22')).toBe('22 Dec 2026');
    expect(formatDate('')).toBe('');
  });
});
