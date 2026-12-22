import { describe, expect, it } from 'vitest';
import {
  addItem,
  generateItemId,
  itemLabel,
  renameItem,
  selectOptions,
  setItemActive,
  SETTINGS_LISTS,
  validateLabel,
} from './settingsLists';

const items = [
  { id: 'ct_retail', label: 'Retail', active: true },
  { id: 'ct_hotel', label: 'Hotel', active: false },
];

describe('defaults', () => {
  it('seeds the lists from the spec with permanent ids', () => {
    const byKey = Object.fromEntries(SETTINGS_LISTS.map((list) => [list.key, list.defaults]));
    expect(byKey.customerTypes.map((i) => i.label)).toEqual(['Retail', 'Wholesale', 'Hotel', 'Restaurant']);
    expect(byKey.billingTypes.map((i) => i.label)).toEqual(['Cash', 'Credit', 'Monthly']);
    expect(byKey.paymentModes.map((i) => i.label)).toEqual(['Paid', 'Credit']);
    const allIds = SETTINGS_LISTS.flatMap((list) => list.defaults.map((i) => i.id));
    expect(new Set(allIds).size).toBe(allIds.length);
  });
});

describe('validateLabel', () => {
  it('rejects empty and duplicate labels, ignoring case and extra spaces', () => {
    expect(validateLabel(items, '   ')).toBe('Enter a name.');
    expect(validateLabel(items, ' retail ')).toMatch(/already/);
    expect(validateLabel(items, 'HOTEL')).toMatch(/already/);
  });

  it('allows keeping the same label when renaming that item', () => {
    expect(validateLabel(items, 'Retail', 'ct_retail')).toBe('');
  });

  it('rejects very long labels', () => {
    expect(validateLabel(items, 'x'.repeat(41))).toMatch(/40/);
  });
});

describe('generateItemId', () => {
  it('creates a prefixed id not already in the list', () => {
    const values = [0.123, 0.456];
    let call = 0;
    const random = () => values[call++];
    const first = generateItemId('ct', [], () => 0.123);
    const id = generateItemId('ct', [{ id: first }], random);
    expect(id.startsWith('ct_')).toBe(true);
    expect(id).not.toBe(first);
  });
});

describe('addItem', () => {
  it('adds an active item with a new id and a cleaned label', () => {
    const result = addItem(items, '  Caterer ', 'ct', () => 0.5);
    expect(result.error).toBe('');
    expect(result.items).toHaveLength(3);
    expect(result.items[2]).toMatchObject({ label: 'Caterer', active: true });
    expect(result.items[2].id.startsWith('ct_')).toBe(true);
  });

  it('returns an error and the unchanged list for duplicates', () => {
    const result = addItem(items, 'retail', 'ct');
    expect(result.error).toMatch(/already/);
    expect(result.items).toBe(items);
  });
});

describe('renameItem', () => {
  it('changes only the label and keeps the id', () => {
    const result = renameItem(items, 'ct_retail', 'Retail Shop');
    expect(result.items[0]).toEqual({ id: 'ct_retail', label: 'Retail Shop', active: true });
  });

  it('errors for a missing item', () => {
    expect(renameItem(items, 'nope', 'X').error).toMatch(/no longer exists/);
  });
});

describe('setItemActive', () => {
  it('toggles active without touching other items', () => {
    const result = setItemActive(items, 'ct_hotel', true);
    expect(result.items[1].active).toBe(true);
    expect(result.items[0]).toBe(items[0]);
  });
});

describe('itemLabel', () => {
  it('shows the current label for an id', () => {
    expect(itemLabel(items, 'ct_retail')).toBe('Retail');
    expect(itemLabel(items, '')).toBe('');
    expect(itemLabel(items, 'gone')).toBe('Unknown');
  });
});

describe('selectOptions', () => {
  it('lists only active items for a new record', () => {
    expect(selectOptions(items).map((o) => o.value)).toEqual(['ct_retail']);
  });

  it("keeps a record's current inactive value, marked as inactive", () => {
    expect(selectOptions(items, 'ct_hotel')).toEqual([
      { value: 'ct_retail', label: 'Retail' },
      { value: 'ct_hotel', label: 'Hotel (inactive)' },
    ]);
  });
});
