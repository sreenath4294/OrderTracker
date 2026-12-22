// Turns activity log entries into plain sentences for the order timeline. Pure functions.

import { formatDate } from './dates';
import { formatCurrency, formatCurrencyPrecise, formatWeight } from './format';
import { itemLabel } from './settingsLists';
import { priceUnitSuffix } from './productPricing';

const ACTION_TITLES = {
  create: 'Created',
  edit: 'Edited',
  status: 'Status changed',
  assign: 'Added to route run',
  unassign: 'Removed from route run',
  payment: 'Payment recorded',
};

const FIELD_LABELS = {
  customerName: 'Customer',
  deliveryDate: 'Delivery date',
  paymentMode: 'Payment mode',
  notes: 'Notes',
  totalWeight: 'Total weight',
  totalAmount: 'Total',
  status: 'Status',
};

export function describeItem(item) {
  const each = item.packType === 'bag' && item.weighing !== 'fixed' ? ` × ${formatWeight(item.weightPerUnit)}` : '';
  const unit = `/${priceUnitSuffix(item.packType, item.weighing)}`;
  return `${item.productName} ${item.quantity}${each} @ ${formatCurrencyPrecise(item.unitPrice)}${unit}`;
}

function describeItems(items) {
  if (!Array.isArray(items) || items.length === 0) return 'none';
  return items.map(describeItem).join('; ');
}

function formatValue(field, value, context) {
  if (value === null || value === undefined || value === '') return '(none)';
  switch (field) {
    case 'deliveryDate':
      return formatDate(value);
    case 'totalAmount':
      return formatCurrency(value);
    case 'totalWeight':
      return formatWeight(value);
    case 'paymentMode':
      return itemLabel(context.paymentModes ?? [], value);
    default:
      return String(value);
  }
}

/**
 * entry: { action, oldValue, newValue, userName }
 * context: { paymentModes } so payment mode ids show their current names.
 * Returns { title, lines }.
 */
export function describeActivity(entry, context = {}) {
  const title = `${ACTION_TITLES[entry.action] ?? entry.action} by ${entry.userName || 'someone'}`;
  const before = entry.oldValue ?? {};
  const after = entry.newValue ?? {};
  const lines = [];

  if (entry.action === 'create') {
    lines.push(`${after.orderNumber ?? ''} for ${after.customerName ?? ''}`.trim());
    lines.push(`Delivery ${formatValue('deliveryDate', after.deliveryDate, context)}`);
    lines.push(`Total ${formatValue('totalAmount', after.totalAmount, context)} · ${formatValue('totalWeight', after.totalWeight, context)}`);
    return { title, lines };
  }

  if (entry.action === 'payment') {
    const p = after;
    lines.push(`${formatCurrency(p.amount)} · ${itemLabel(context.paymentModes ?? [], p.mode)}${p.automatic ? ' · automatic' : ''}`);
    lines.push(`Date ${formatDate(p.date)}`);
    if (p.notes) lines.push(`Notes: ${p.notes}`);
    return { title, lines };
  }

  if (entry.action === 'assign' || entry.action === 'unassign') {
    const run = entry.action === 'assign' ? after : before;
    lines.push([run.routeName, formatDate(run.date), run.vehicleName].filter(Boolean).join(' · '));
    return { title, lines };
  }

  Object.keys(after).forEach((field) => {
    if (field === 'customerId' || field === 'reason') return;
    if (field === 'items') {
      lines.push(`Products before: ${describeItems(before.items)}`);
      lines.push(`Products after: ${describeItems(after.items)}`);
      return;
    }
    const label = FIELD_LABELS[field] ?? field;
    lines.push(`${label}: ${formatValue(field, before[field], context)} → ${formatValue(field, after[field], context)}`);
  });

  if (after.reason) lines.push(`Reason: ${after.reason}`);
  return { title, lines };
}
