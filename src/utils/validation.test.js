import { describe, expect, it } from 'vitest';
import {
  canChangeAccess,
  hasErrors,
  parsePositiveDecimal,
  productToFormValues,
  validateCustomer,
  validateEmail,
  validatePhone,
  validateProduct,
  validateRoute,
  validateStaff,
  validateUid,
  validateVehicle,
  vehicleToFormValues,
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
    expect(data).toEqual({ name: 'Prawns', packType: 'bag', bagWeight: 'variable', fixedWeight: null, price: 450 });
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
      bagWeight: 'variable',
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


describe('validateVehicle', () => {
  const vehicles = [{ id: 'v1', name: 'Van 1', number: 'TS09AB1234' }];

  it('accepts a vehicle and uppercases the number', () => {
    const { errors, data } = validateVehicle({ name: ' Van  2 ', number: 'ts09 cd 5678', payloadKg: '1500' }, vehicles);
    expect(hasErrors(errors)).toBe(false);
    expect(data).toEqual({ name: 'Van 2', number: 'TS09 CD 5678', payloadKg: 1500 });
  });

  it('allows an empty registration number', () => {
    expect(hasErrors(validateVehicle({ name: 'Van 3', number: '', payloadKg: '800' }, vehicles).errors)).toBe(false);
  });

  it('requires a name and a positive payload', () => {
    const { errors } = validateVehicle({ name: '', number: '', payloadKg: '0' });
    expect(errors.name).toBeDefined();
    expect(errors.payloadKg).toMatch(/more than 0/);
  });

  it('blocks duplicate names and numbers, except for the same vehicle', () => {
    const values = { name: 'van 1', number: 'ts09ab1234', payloadKg: '100' };
    const { errors } = validateVehicle(values, vehicles);
    expect(errors.name).toMatch(/already exists/);
    expect(errors.number).toMatch(/already has/);
    expect(hasErrors(validateVehicle(values, vehicles, 'v1').errors)).toBe(false);
  });

  it('converts a stored vehicle to form values', () => {
    expect(vehicleToFormValues({ name: 'Van 1', payloadKg: 1500 })).toEqual({ name: 'Van 1', number: '', payloadKg: '1500' });
  });
});

describe('validateRoute', () => {
  it('requires a unique name and keeps notes', () => {
    const routes = [{ id: 'r1', name: 'Ameerpet route' }];
    expect(validateRoute({ name: 'AMEERPET ROUTE' }, routes).errors.name).toMatch(/already exists/);
    const { errors, data } = validateRoute({ name: 'Kukatpally', notes: ' Morning only ' }, routes);
    expect(hasErrors(errors)).toBe(false);
    expect(data).toEqual({ name: 'Kukatpally', notes: 'Morning only' });
  });

  it('limits notes to 500 characters', () => {
    expect(validateRoute({ name: 'X', notes: 'a'.repeat(501) }).errors.notes).toBeDefined();
  });
});

describe('staff validation', () => {
  it('checks UIDs', () => {
    expect(validateUid('')).toMatch(/Paste/);
    expect(validateUid('abc def ghi')).toMatch(/no spaces/);
    expect(validateUid('aB3xY9kLmN2pQ7rS1tUvW4xYz5ab')).toBe('');
  });

  it('checks emails', () => {
    expect(validateEmail('')).toMatch(/Enter/);
    expect(validateEmail('ravi@')).toMatch(/valid/);
    expect(validateEmail('ravi@example.com')).toBe('');
  });

  it('accepts a new staff member and lowercases the email', () => {
    const { errors, data } = validateStaff(
      { uid: 'aB3xY9kLmN2pQ7rS1tUvW4xYz5ab', name: 'Ravi', email: 'Ravi@Example.com', phone: '', role: 'office' },
      { isNew: true },
    );
    expect(hasErrors(errors)).toBe(false);
    expect(data.email).toBe('ravi@example.com');
  });

  it('blocks a UID that already has a profile', () => {
    const { errors } = validateStaff(
      { uid: 'existingUid123', name: 'A', email: 'a@b.co', role: 'office' },
      { isNew: true, existingStaff: [{ id: 'existingUid123' }] },
    );
    expect(errors.uid).toMatch(/already exists/);
  });

  it('does not check the UID when editing', () => {
    const { errors } = validateStaff({ uid: '', name: 'A', email: 'a@b.co', role: 'admin' }, { isNew: false });
    expect(hasErrors(errors)).toBe(false);
  });

  it('rejects roles other than admin and office', () => {
    expect(validateStaff({ name: 'A', email: 'a@b.co', role: 'delivery' }).errors.role).toBeDefined();
  });

  it('stops admins from changing their own access', () => {
    expect(canChangeAccess('me', 'me')).toBe(false);
    expect(canChangeAccess('me', 'someone')).toBe(true);
  });
});

describe('fixed-weight bags', () => {
  it('needs a fixed weight and keeps it', () => {
    const missing = validateProduct({ name: 'Ghee 1kg', packType: 'bag', bagWeight: 'fixed', fixedWeight: '', price: '90' });
    expect(missing.errors.fixedWeight).toBe('Enter the weight of one bag.');
    const ok = validateProduct({ name: 'Ghee 1kg', packType: 'bag', bagWeight: 'fixed', fixedWeight: '1', price: '90' });
    expect(hasErrors(ok.errors)).toBe(false);
    expect(ok.data).toEqual({ name: 'Ghee 1kg', packType: 'bag', bagWeight: 'fixed', fixedWeight: 1, price: 90 });
  });
});
