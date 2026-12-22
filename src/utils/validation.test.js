import { describe, expect, it } from 'vitest';
import {
  hasErrors,
  parsePositiveDecimal,
  productToFormValues,
  validateCustomer,
  validatePhone,
  validateProduct,
} from './validation';

describe('parsePositiveDecimal', () => {
  it('accepts whole numbers, decimals and thousands separators', () => {
    expect(parsePositiveDecimal('120')).toEqual({ value: 120 });
    expect(parsePositiveDecimal(' 120.5 ')).toEqual({ value: 120.5 });
    expect(parsePositiveDecimal('1,200.50')).toEqual({ value: 1200.5 });
    expect(parsePositiveDecimal('.5')).toEqual({ value: 0.5 });
  });

  it('reports what is wrong', () => {
    expect(parsePositiveDecimal('')).toEqual({ error: 'required' });
    expect(parsePositiveDecimal('abc')).toEqual({ error: 'invalid' });
    expect(parsePositiveDecimal('-5')).toEqual({ error: 'invalid' });
    expect(parsePositiveDecimal('1.234')).toEqual({ error: 'decimals' });
    expect(parsePositiveDecimal('0')).toEqual({ error: 'notPositive' });
  });
});

describe('validateProduct', () => {
  const existing = [{ id: 'p1', name: 'Chicken Nuggets 1kg' }];

  it('accepts a bag product and ignores any fixed weight', () => {
    const { errors, data } = validateProduct(
      { name: ' Prawns ', packType: 'bag', fixedWeight: '5', price: '450' },
      existing,
    );
    expect(hasErrors(errors)).toBe(false);
    expect(data).toEqual({ name: 'Prawns', packType: 'bag', fixedWeight: null, price: 450 });
  });

  it('requires a fixed weight for a box product', () => {
    const { errors } = validateProduct({ name: 'Fries', packType: 'box', fixedWeight: '', price: '900' });
    expect(errors.fixedWeight).toBe('Enter the weight of one box.');
  });

  it('accepts a box product with a fixed weight', () => {
    const { errors, data } = validateProduct({ name: 'Fries', packType: 'box', fixedWeight: '2.5', price: '900' });
    expect(hasErrors(errors)).toBe(false);
    expect(data.fixedWeight).toBe(2.5);
  });

  it('blocks duplicate names but allows saving the same product', () => {
    const values = { name: 'chicken nuggets 1KG', packType: 'bag', fixedWeight: '', price: '10' };
    expect(validateProduct(values, existing).errors.name).toMatch(/already exists/);
    expect(validateProduct(values, existing, 'p1').errors.name).toBeUndefined();
  });

  it('requires a positive price', () => {
    expect(validateProduct({ name: 'X', packType: 'bag', price: '' }).errors.price).toBe('Enter a price.');
    expect(validateProduct({ name: 'X', packType: 'bag', price: '0' }).errors.price).toMatch(/more than 0/);
  });

  it('converts a stored product back to form values', () => {
    expect(productToFormValues({ name: 'Fries', packType: 'box', fixedWeight: 2.5, price: 900 })).toEqual({
      name: 'Fries',
      packType: 'box',
      fixedWeight: '2.5',
      price: '900',
    });
  });
});

describe('validatePhone', () => {
  it('allows empty, 10 to 15 digits, spaces, dashes and a leading +', () => {
    expect(validatePhone('')).toBe('');
    expect(validatePhone('98480 12345')).toBe('');
    expect(validatePhone('+91 98480-12345')).toBe('');
  });

  it('rejects too few digits or letters', () => {
    expect(validatePhone('12345')).toMatch(/10 to 15/);
    expect(validatePhone('98480abc12')).toMatch(/only digits/);
  });
});

describe('validateCustomer', () => {
  const lists = {
    customerTypes: [{ id: 'ct_retail', label: 'Retail', active: true }],
    billingTypes: [{ id: 'bt_cash', label: 'Cash', active: true }],
    paymentModes: [{ id: 'pm_credit', label: 'Credit', active: false }],
  };

  it('accepts a complete customer, including a deactivated saved value', () => {
    const { errors, data } = validateCustomer(
      {
        name: ' Ravi  Stores ',
        location: 'Ameerpet',
        customerType: 'ct_retail',
        billingType: 'bt_cash',
        paymentType: 'pm_credit',
        phone: '',
      },
      lists,
    );
    expect(hasErrors(errors)).toBe(false);
    expect(data.name).toBe('Ravi Stores');
  });

  it('requires name, location and all three list choices', () => {
    const { errors } = validateCustomer({ name: '', location: '' }, lists);
    expect(Object.keys(errors).sort()).toEqual(
      ['billingType', 'customerType', 'location', 'name', 'paymentType'].sort(),
    );
  });

  it('rejects ids that are not in the lists', () => {
    const { errors } = validateCustomer(
      { name: 'A', location: 'B', customerType: 'ct_gone', billingType: 'bt_cash', paymentType: 'pm_credit' },
      lists,
    );
    expect(errors.customerType).toBeDefined();
  });
});
