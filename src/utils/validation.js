// Form validation for products and customers. Pure functions.
import { findItem } from './settingsLists';
import { normalizeText } from './text';

export const PACK_TYPES = Object.freeze({ BAG: 'bag', BOX: 'box' });

/**
 * Parses a positive decimal typed by the user ("120", "120.5", "1,200.50").
 * Returns { value } or { error } where error is 'required' | 'invalid' | 'decimals' | 'notPositive'.
 */
export function parsePositiveDecimal(raw, { maxDecimals = 2 } = {}) {
  const text = String(raw ?? '')
    .trim()
    .replace(/,/g, '');
  if (!text) return { error: 'required' };
  if (!/^\d*\.?\d*$/.test(text) || text === '.') return { error: 'invalid' };
  const decimals = text.includes('.') ? text.split('.')[1] : '';
  if (decimals.length > maxDecimals) return { error: 'decimals' };
  const value = Number(text);
  if (!Number.isFinite(value)) return { error: 'invalid' };
  if (value <= 0) return { error: 'notPositive' };
  return { value };
}

function decimalMessage(error, { required, example, field }) {
  switch (error) {
    case 'required':
      return required;
    case 'invalid':
      return `Enter a number, like ${example}.`;
    case 'decimals':
      return 'Use at most 2 decimal places.';
    case 'notPositive':
      return `${field} must be more than 0.`;
    default:
      return '';
  }
}

// ---------- Products ----------

export const EMPTY_PRODUCT_FORM = Object.freeze({
  name: '',
  packType: PACK_TYPES.BAG,
  fixedWeight: '',
  price: '',
});

export function productToFormValues(product) {
  return {
    name: product.name ?? '',
    packType: product.packType === PACK_TYPES.BOX ? PACK_TYPES.BOX : PACK_TYPES.BAG,
    fixedWeight: product.fixedWeight != null ? String(product.fixedWeight) : '',
    price: product.price != null ? String(product.price) : '',
  };
}

/**
 * Validates the product form.
 * otherProducts: all products, used to block duplicate names. currentId: the product being edited.
 * Returns { errors, data }. data is only meaningful when errors is empty.
 */
export function validateProduct(values, otherProducts = [], currentId = null) {
  const errors = {};
  const name = String(values.name ?? '')
    .replace(/\s+/g, ' ')
    .trim();

  if (!name) {
    errors.name = 'Enter a product name.';
  } else if (name.length > 100) {
    errors.name = 'Keep the name to 100 characters or fewer.';
  } else if (
    otherProducts.some((p) => p.id !== currentId && normalizeText(p.name) === normalizeText(name))
  ) {
    errors.name = 'A product with this name already exists.';
  }

  const packType = values.packType;
  if (packType !== PACK_TYPES.BAG && packType !== PACK_TYPES.BOX) {
    errors.packType = 'Choose Bag or Box.';
  }

  let fixedWeight = null;
  if (packType === PACK_TYPES.BOX) {
    const parsed = parsePositiveDecimal(values.fixedWeight);
    if (parsed.error) {
      errors.fixedWeight = decimalMessage(parsed.error, {
        required: 'Enter the weight of one box.',
        example: '5 or 2.5',
        field: 'Weight',
      });
    } else {
      fixedWeight = parsed.value;
    }
  }

  const priceParsed = parsePositiveDecimal(values.price);
  const price = priceParsed.value ?? null;
  if (priceParsed.error) {
    errors.price = decimalMessage(priceParsed.error, {
      required: 'Enter a price.',
      example: '120 or 120.50',
      field: 'Price',
    });
  }

  return { errors, data: { name, packType, fixedWeight, price } };
}

// ---------- Customers ----------

export const EMPTY_CUSTOMER_FORM = Object.freeze({
  name: '',
  location: '',
  customerType: '',
  billingType: '',
  paymentType: '',
  phone: '',
});

export function customerToFormValues(customer) {
  return {
    name: customer.name ?? '',
    location: customer.location ?? '',
    customerType: customer.customerType ?? '',
    billingType: customer.billingType ?? '',
    paymentType: customer.paymentType ?? '',
    phone: customer.phone ?? '',
  };
}

// Returns an error message or '' for an optional phone number.
export function validatePhone(phone) {
  const text = String(phone ?? '').trim();
  if (!text) return '';
  if (!/^\+?[\d\s-]+$/.test(text)) return 'Use only digits, spaces, dashes and a leading +.';
  const digits = text.replace(/\D/g, '');
  if (digits.length < 10 || digits.length > 15) return 'Enter a phone number with 10 to 15 digits.';
  return '';
}

/**
 * Validates the customer form.
 * lists: { customerTypes, billingTypes, paymentModes } from settings.
 */
export function validateCustomer(values, lists) {
  const errors = {};
  const clean = (value) =>
    String(value ?? '')
      .replace(/\s+/g, ' ')
      .trim();

  const name = clean(values.name);
  const location = clean(values.location);
  const phone = String(values.phone ?? '').trim();

  if (!name) errors.name = 'Enter the customer name.';
  else if (name.length > 100) errors.name = 'Keep the name to 100 characters or fewer.';

  if (!location) errors.location = 'Enter the location.';
  else if (location.length > 150) errors.location = 'Keep the location to 150 characters or fewer.';

  const checkList = (field, items, message) => {
    if (!values[field] || !findItem(items ?? [], values[field])) errors[field] = message;
  };
  checkList('customerType', lists.customerTypes, 'Choose a customer type.');
  checkList('billingType', lists.billingTypes, 'Choose a billing type.');
  checkList('paymentType', lists.paymentModes, 'Choose a default payment mode.');

  const phoneError = validatePhone(phone);
  if (phoneError) errors.phone = phoneError;

  return {
    errors,
    data: {
      name,
      location,
      customerType: values.customerType,
      billingType: values.billingType,
      paymentType: values.paymentType,
      phone,
    },
  };
}

export function hasErrors(errors) {
  return Object.keys(errors).length > 0;
}
