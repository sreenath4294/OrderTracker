import { describe, expect, it } from 'vitest';
import {
  applyProductToLine,
  diffOrder,
  emptyLine,
  orderFormHasErrors,
  previewTotals,
  validateOrderForm,
} from './orderForm';

const box = { id: 'p-box', name: 'Fries 5kg box', packType: 'box', fixedWeight: 5, price: 900, active: true };
const bag = { id: 'p-bag', name: 'Chicken nuggets', packType: 'bag', fixedWeight: null, price: 187.5, active: true };
const oldBag = { id: 'p-old', name: 'Old item', packType: 'bag', price: 100, active: false };
const products = [box, bag, oldBag];
const customers = [
  { id: 'c1', name: 'Ravi Stores', active: true, paymentType: 'pm_credit' },
  { id: 'c2', name: 'Closed Hotel', active: false },
];
const paymentModes = [
  { id: 'pm_paid', label: 'Paid', active: true },
  { id: 'pm_credit', label: 'Credit', active: true },
];
const context = { customers, products, paymentModes };

function line(product, quantity, weight, price) {
  const filled = applyProductToLine(emptyLine(), product);
  return {
    ...filled,
    quantity: String(quantity),
    weightPerUnit: weight === undefined ? filled.weightPerUnit : String(weight),
    unitPrice: price === undefined ? filled.unitPrice : String(price),
  };
}

const baseValues = (lines) => ({
  customerId: 'c1',
  deliveryDate: '2026-12-23',
  paymentMode: 'pm_credit',
  notes: '',
  lines,
});

describe('applyProductToLine', () => {
  it('locks a box line to the fixed weight and copies the price', () => {
    const filled = applyProductToLine(emptyLine(), box);
    expect(filled).toMatchObject({ packType: 'box', weightPerUnit: '5', unitPrice: '900' });
  });

  it('leaves the bag weight for the user to enter', () => {
    expect(applyProductToLine(emptyLine(), bag)).toMatchObject({ packType: 'bag', weightPerUnit: '', unitPrice: '187.5' });
  });
});

describe('validateOrderForm', () => {
  it('builds order data with line and order totals', () => {
    const result = validateOrderForm(baseValues([line(box, 3), line(bag, 3, 2.35)]), context);
    expect(orderFormHasErrors(result)).toBe(false);
    expect(result.data.customerName).toBe('Ravi Stores');
    expect(result.data.items[1]).toEqual({
      productId: 'p-bag',
      productName: 'Chicken nuggets',
      packType: 'bag',
      weighing: 'variable',
      quantity: 3,
      weightPerUnit: 2.35,
      unitPrice: 187.5,
      lineWeight: 7.05,
      lineTotal: 1321.875,
    });
    expect(result.data.totalWeight).toBe(22.05);
    expect(result.data.totalAmount).toBe(4021.88);
    expect(result.data.taxAmount).toBe(0);
  });

  it('requires a weight per bag for bag lines', () => {
    const bagLine = line(bag, 2, '');
    const result = validateOrderForm(baseValues([bagLine]), context);
    expect(result.lineErrors[bagLine.key].weightPerUnit).toBe('Enter the weight of one bag.');
  });

  it('uses the edited price, not the product price', () => {
    const result = validateOrderForm(baseValues([line(box, 2, undefined, 850)]), context);
    expect(result.data.items[0].lineTotal).toBe(1700);
  });

  it('rejects zero and fractional quantities', () => {
    const zero = line(box, 0);
    const half = line(box, 1.5);
    const result = validateOrderForm(baseValues([zero, half]), context);
    expect(result.lineErrors[zero.key].quantity).toMatch(/at least 1/);
    expect(result.lineErrors[half.key].quantity).toMatch(/whole number/);
  });

  it('requires a customer, date, payment mode and at least one line', () => {
    const result = validateOrderForm({ customerId: '', deliveryDate: '', paymentMode: '', lines: [] }, context);
    expect(Object.keys(result.errors).sort()).toEqual(['customerId', 'deliveryDate', 'lines', 'paymentMode']);
  });

  it('blocks inactive customers and products on new orders', () => {
    const oldLine = line(oldBag, 1, 1);
    const result = validateOrderForm({ ...baseValues([oldLine]), customerId: 'c2' }, context);
    expect(result.errors.customerId).toBeDefined();
    expect(result.lineErrors[oldLine.key].productId).toBeDefined();
  });

  it('keeps inactive customers and products that were already on the order being edited', () => {
    const oldLine = line(oldBag, 1, 1);
    const original = { customerId: 'c2', paymentMode: 'pm_credit', items: [{ productId: 'p-old' }] };
    const result = validateOrderForm({ ...baseValues([oldLine]), customerId: 'c2' }, { ...context, original });
    expect(orderFormHasErrors(result)).toBe(false);
  });
});

describe('previewTotals', () => {
  it('shows live totals while typing, ignoring incomplete values', () => {
    const lines = [line(box, 2), { ...line(bag, 3), weightPerUnit: '2.' }, { ...emptyLine() }];
    // Box: 2 × 5 kg, ₹1,800. Bag: "2." reads as 2 kg, so 3 × 2 kg = 6 kg × ₹187.50 = ₹1,125.
    expect(previewTotals(lines)).toEqual({ totalWeight: 16, totalAmount: 2925 });
  });
});

describe('diffOrder', () => {
  it('lists only changed fields', () => {
    const before = { deliveryDate: '2026-12-23', notes: '', totalAmount: 100, items: [{ productId: 'a' }] };
    const after = { deliveryDate: '2026-12-24', notes: '', totalAmount: 100, items: [{ productId: 'a' }] };
    expect(diffOrder(before, after)).toEqual({
      oldValue: { deliveryDate: '2026-12-23' },
      newValue: { deliveryDate: '2026-12-24' },
    });
  });

  it('returns nulls when nothing changed', () => {
    expect(diffOrder({ notes: 'x' }, { notes: 'x' })).toEqual({ oldValue: null, newValue: null });
  });
});

describe('fixed-weight bags on an order', () => {
  it('locks the weight, prices per bag and needs no weight entry', () => {
    const ghee = { id: 'p-ghee', name: 'Ghee 1kg bag', packType: 'bag', bagWeight: 'fixed', fixedWeight: 1, price: 90, active: true };
    const filled = applyProductToLine(emptyLine(), ghee);
    expect(filled).toMatchObject({ weighing: 'fixed', weightPerUnit: '1', unitPrice: '90' });
    const result = validateOrderForm(baseValues([{ ...filled, quantity: '3' }]), { ...context, products: [...products, ghee] });
    expect(orderFormHasErrors(result)).toBe(false);
    expect(result.data.items[0]).toMatchObject({ weighing: 'fixed', lineWeight: 3, lineTotal: 270 });
    expect(result.data.totalAmount).toBe(270);
  });
});
