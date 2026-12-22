// Editable settings lists. Each item is { id, label, active }.
// The id never changes; records store the id and screens show the current label,
// so renaming an item changes the name shown everywhere.

export const SETTINGS_LISTS = Object.freeze([
  {
    key: 'customerTypes',
    title: 'Customer types',
    idPrefix: 'ct',
    defaults: [
      { id: 'ct_retail', label: 'Retail', active: true },
      { id: 'ct_wholesale', label: 'Wholesale', active: true },
      { id: 'ct_hotel', label: 'Hotel', active: true },
      { id: 'ct_restaurant', label: 'Restaurant', active: true },
    ],
  },
  {
    key: 'billingTypes',
    title: 'Billing types',
    idPrefix: 'bt',
    defaults: [
      { id: 'bt_cash', label: 'Cash', active: true },
      { id: 'bt_credit', label: 'Credit', active: true },
      { id: 'bt_monthly', label: 'Monthly', active: true },
    ],
  },
  {
    key: 'paymentModes',
    title: 'Payment modes',
    idPrefix: 'pm',
    defaults: [
      { id: 'pm_paid', label: 'Paid', active: true },
      { id: 'pm_credit', label: 'Credit', active: true },
    ],
  },
]);

export const SETTINGS_KEYS = Object.freeze(SETTINGS_LISTS.map((list) => list.key));

export const MAX_LABEL_LENGTH = 40;

export function getListConfig(key) {
  return SETTINGS_LISTS.find((list) => list.key === key);
}

export function normalizeLabel(label) {
  return String(label ?? '')
    .replace(/\s+/g, ' ')
    .trim();
}

// Returns an error message, or '' when the label is acceptable.
export function validateLabel(items, label, excludeId = null) {
  const clean = normalizeLabel(label);
  if (!clean) return 'Enter a name.';
  if (clean.length > MAX_LABEL_LENGTH) return `Keep names to ${MAX_LABEL_LENGTH} characters or fewer.`;
  const duplicate = items.some(
    (item) => item.id !== excludeId && normalizeLabel(item.label).toLowerCase() === clean.toLowerCase(),
  );
  if (duplicate) return `"${clean}" is already in this list.`;
  return '';
}

export function generateItemId(prefix, items, random = Math.random) {
  const taken = new Set(items.map((item) => item.id));
  let id;
  do {
    id = `${prefix}_${random().toString(36).slice(2, 10)}`;
  } while (taken.has(id) || id.length <= prefix.length + 1);
  return id;
}

export function findItem(items, id) {
  return items.find((item) => item.id === id) || null;
}

// The label to show for a stored id.
export function itemLabel(items, id) {
  if (!id) return '';
  const item = findItem(items, id);
  return item ? item.label : 'Unknown';
}

/**
 * Dropdown options: active items, plus the record's current value if it has
 * since been deactivated (so editing a record never silently changes it).
 */
export function selectOptions(items, currentId = '') {
  return items
    .filter((item) => item.active || item.id === currentId)
    .map((item) => ({
      value: item.id,
      label: item.active ? item.label : `${item.label} (inactive)`,
    }));
}

// The following return { items, error }. On error, items is the unchanged list.

export function addItem(items, label, prefix, random = Math.random) {
  const error = validateLabel(items, label);
  if (error) return { items, error };
  const item = { id: generateItemId(prefix, items, random), label: normalizeLabel(label), active: true };
  return { items: [...items, item], error: '' };
}

export function renameItem(items, id, label) {
  if (!findItem(items, id)) return { items, error: 'This item no longer exists.' };
  const error = validateLabel(items, label, id);
  if (error) return { items, error };
  return {
    items: items.map((item) => (item.id === id ? { ...item, label: normalizeLabel(label) } : item)),
    error: '',
  };
}

export function setItemActive(items, id, active) {
  if (!findItem(items, id)) return { items, error: 'This item no longer exists.' };
  return {
    items: items.map((item) => (item.id === id ? { ...item, active: Boolean(active) } : item)),
    error: '',
  };
}
export const PAID_MODE_ID = 'pm_paid';
