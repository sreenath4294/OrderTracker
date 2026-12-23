// Form validation for master data (products, customers, vehicles, routes, staff). Pure functions.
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
  bagWeight: 'variable',
  fixedWeight: '',
  price: '',
});

export function productToFormValues(product) {
  return {
    name: product.name ?? '',
    packType: product.packType === PACK_TYPES.BOX ? PACK_TYPES.BOX : PACK_TYPES.BAG,
    bagWeight: product.bagWeight === 'fixed' ? 'fixed' : 'variable',
    fixedWeight: product.fixedWeight != null ? String(product.fixedWeight) : '',
    price: product.price != null ? String(product.price) : '',
  };
}

/**
 * Validates the product form.
 * Boxes and fixed-weight bags need a fixed weight. Fixed-weight bags are priced per bag; boxes per box;
 * variable bags per kg.
 * otherProducts: all products, used to block duplicate names. currentId: the product being edited.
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

  const isBox = packType === PACK_TYPES.BOX;
  const isBag = packType === PACK_TYPES.BAG;
  const bagWeight = isBag ? (values.bagWeight === 'fixed' ? 'fixed' : 'variable') : null;
  const hasFixedWeight = isBox || (isBag && bagWeight === 'fixed');

  let fixedWeight = null;
  if (hasFixedWeight) {
    const parsed = parsePositiveDecimal(values.fixedWeight);
    if (parsed.error) {
      errors.fixedWeight = decimalMessage(parsed.error, {
        required: isBox ? 'Enter the weight of one box.' : 'Enter the weight of one bag.',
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

  return { errors, data: { name, packType, bagWeight, fixedWeight, price } };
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

function cleanSpaces(value) {
  return String(value ?? '')
    .replace(/\s+/g, ' ')
    .trim();
}

function isDuplicate(list, field, value, currentId) {
  const needle = normalizeText(value);
  return list.some((entry) => entry.id !== currentId && normalizeText(entry[field]) === needle);
}

// ---------- Vehicles ----------

export const EMPTY_VEHICLE_FORM = Object.freeze({ name: '', number: '', payloadKg: '' });

export function vehicleToFormValues(vehicle) {
  return {
    name: vehicle.name ?? '',
    number: vehicle.number ?? '',
    payloadKg: vehicle.payloadKg != null ? String(vehicle.payloadKg) : '',
  };
}

export function validateVehicle(values, otherVehicles = [], currentId = null) {
  const errors = {};
  const name = cleanSpaces(values.name);
  const number = cleanSpaces(values.number).toUpperCase();

  if (!name) errors.name = 'Enter a vehicle name, like Van 1.';
  else if (name.length > 60) errors.name = 'Keep the name to 60 characters or fewer.';
  else if (isDuplicate(otherVehicles, 'name', name, currentId)) errors.name = 'A vehicle with this name already exists.';

  if (number) {
    if (!/^[A-Z0-9 -]+$/.test(number)) errors.number = 'Use only letters, digits, spaces and dashes.';
    else if (number.length > 20) errors.number = 'Keep the number to 20 characters or fewer.';
    else if (isDuplicate(otherVehicles, 'number', number, currentId)) {
      errors.number = 'Another vehicle already has this registration number.';
    }
  }

  const parsed = parsePositiveDecimal(values.payloadKg);
  if (parsed.error) {
    errors.payloadKg = decimalMessage(parsed.error, {
      required: 'Enter the maximum load in kg.',
      example: '1500 or 750.5',
      field: 'Maximum load',
    });
  }

  return { errors, data: { name, number, payloadKg: parsed.value ?? null } };
}

// ---------- Routes ----------

export const EMPTY_ROUTE_FORM = Object.freeze({ name: '', notes: '' });

export function routeToFormValues(route) {
  return { name: route.name ?? '', notes: route.notes ?? '' };
}

export function validateRoute(values, otherRoutes = [], currentId = null) {
  const errors = {};
  const name = cleanSpaces(values.name);
  const notes = String(values.notes ?? '').trim();

  if (!name) errors.name = 'Enter a route name, like Ameerpet route.';
  else if (name.length > 80) errors.name = 'Keep the name to 80 characters or fewer.';
  else if (isDuplicate(otherRoutes, 'name', name, currentId)) errors.name = 'A route with this name already exists.';

  if (notes.length > 500) errors.notes = 'Keep notes to 500 characters or fewer.';

  return { errors, data: { name, notes } };
}

// ---------- Staff ----------

export const STAFF_ROLES = Object.freeze(['admin', 'office']);

export const EMPTY_STAFF_FORM = Object.freeze({ uid: '', name: '', email: '', phone: '', role: 'office' });

export function staffToFormValues(staff) {
  return {
    uid: staff.id ?? '',
    name: staff.name ?? '',
    email: staff.email ?? '',
    phone: staff.phone ?? '',
    role: STAFF_ROLES.includes(staff.role) ? staff.role : 'office',
  };
}

// Firebase Auth UIDs are letters and digits (28 characters when created in the console).
export function validateUid(uid) {
  const text = String(uid ?? '').trim();
  if (!text) return 'Paste the User UID from Firebase Authentication.';
  if (!/^[A-Za-z0-9_-]{6,128}$/.test(text)) return 'A UID contains only letters and digits, with no spaces.';
  return '';
}

export function validateEmail(email) {
  const text = String(email ?? '').trim();
  if (!text) return 'Enter the email they sign in with.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text)) return 'Enter a valid email address.';
  return '';
}

/**
 * Validates the staff form.
 * existingStaff: all staff profiles (used to block a duplicate UID when adding).
 */
export function validateStaff(values, { isNew, existingStaff = [] } = {}) {
  const errors = {};
  const uid = String(values.uid ?? '').trim();
  const name = cleanSpaces(values.name);
  const email = String(values.email ?? '')
    .trim()
    .toLowerCase();
  const phone = String(values.phone ?? '').trim();

  if (isNew) {
    const uidError = validateUid(uid);
    if (uidError) errors.uid = uidError;
    else if (existingStaff.some((staff) => staff.id === uid)) errors.uid = 'A staff profile already exists for this UID.';
  }

  if (!name) errors.name = 'Enter the staff member’s name.';
  else if (name.length > 100) errors.name = 'Keep the name to 100 characters or fewer.';

  const emailError = validateEmail(email);
  if (emailError) errors.email = emailError;

  const phoneError = validatePhone(phone);
  if (phoneError) errors.phone = phoneError;

  if (!STAFF_ROLES.includes(values.role)) errors.role = 'Choose Admin or Office.';

  return { errors, data: { uid, name, email, phone, role: values.role } };
}

/**
 * Admins may not change their own role or deactivate themselves,
 * so the app can never be left without an active admin by accident.
 */
export function canChangeAccess(currentUserId, staffId) {
  return currentUserId !== staffId;
}

// ---------- New staff (login created from the app) ----------

export const MIN_TEMP_PASSWORD = 8;

/**
 * Validates a new staff member. Returns { errors, data, password }; the password is kept out of `data`
 * because it is only used to create the login, never stored in the staff profile.
 */
export function validateNewStaff(values, existingStaff = []) {
  const errors = {};
  const name = cleanSpaces(values.name);
  const email = String(values.email ?? '')
    .trim()
    .toLowerCase();
  const phone = String(values.phone ?? '').trim();
  const password = String(values.password ?? '');

  if (!name) errors.name = 'Enter the staff member’s name.';
  else if (name.length > 100) errors.name = 'Keep the name to 100 characters or fewer.';

  const emailError = validateEmail(email);
  if (emailError) errors.email = emailError;
  else if (existingStaff.some((s) => String(s.email ?? '').toLowerCase() === email)) {
    errors.email = 'A staff member with this email already exists.';
  }

  const phoneError = validatePhone(phone);
  if (phoneError) errors.phone = phoneError;

  if (!STAFF_ROLES.includes(values.role)) errors.role = 'Choose Admin or Office.';

  if (password.length < MIN_TEMP_PASSWORD) errors.password = `Use at least ${MIN_TEMP_PASSWORD} characters.`;

  return { errors, data: { name, email, phone, role: values.role }, password };
}
