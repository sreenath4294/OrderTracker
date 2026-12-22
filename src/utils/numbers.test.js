import { describe, expect, it } from 'vitest';
import { roundMoney, roundTo } from './numbers';

describe('roundMoney', () => {
  it('rounds half up to the paisa', () => {
    expect(roundMoney(1321.875)).toBe(1321.88);
    expect(roundMoney(1.005)).toBe(1.01);
    expect(roundMoney(2.004)).toBe(2);
  });

  it('removes floating-point noise', () => {
    expect(roundMoney(0.1 + 0.2)).toBe(0.3);
  });

  it('treats invalid values as zero', () => {
    expect(roundMoney('abc')).toBe(0);
  });
});

describe('roundTo', () => {
  it('rounds to the given number of decimals', () => {
    expect(roundTo(7.0500000001, 2)).toBe(7.05);
    expect(roundTo(1321.87500001, 4)).toBe(1321.875);
    expect(roundTo(0.0000001, 2)).toBe(0);
  });
});
