import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import SelectField from '../components/SelectField';
import TextField from '../components/TextField';
import { useCustomers } from '../hooks/useCustomers';
import { useOrders } from '../hooks/useOrders';
import { useSettings } from '../hooks/useSettings';
import { formatDate } from '../utils/dates';
import { formatCurrency } from '../utils/format';
import { groupOrdersByPaymentStatus, parsePaymentFilters } from '../utils/payments';
import { sortByName } from '../utils/text';

// Orders grouped by payment status: Paid, Partly paid, Unpaid. Filters are kept in the URL.
export default function PaymentsPage() {
  const { orders, loading, error } = useOrders();
  const { customers } = useCustomers();
  const { lists } = useSettings();
  const [searchParams, setSearchParams] = useSearchParams();

  const modeIds = useMemo(() => lists.paymentModes.map((m) => m.id), [lists.paymentModes]);
  const filters = useMemo(() => parsePaymentFilters(searchParams, modeIds), [searchParams, modeIds]);
  const sections = useMemo(() => groupOrdersByPaymentStatus(orders, filters), [orders, filters]);

  const modeOptions = lists.paymentModes.map((m) => ({ value: m.id, label: m.label }));
  const customerOptions = sortByName(customers).map((c) => ({
    value: c.id,
    label: c.active === false ? `${c.name} (inactive)` : c.name,
  }));

  function setFilter(key, value) {
    const next = { ...filters, [key]: value };
    setSearchParams(Object.fromEntries(Object.entries(next).filter(([, v]) => v)), { replace: true });
  }

  return (
    <section className="space-y-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <TextField id="pay-filter-date" label="Delivery date" type="date" value={filters.date} onChange={(e) => setFilter('date', e.target.value)} />
        <SelectField
          id="pay-filter-mode"
          label="Payment mode"
          value={filters.mode}
          onChange={(value) => setFilter('mode', value)}
          options={modeOptions}
          placeholder="All modes"
        />
        <SelectField
          id="pay-filter-customer"
          label="Customer"
          value={filters.customer}
          onChange={(value) => setFilter('customer', value)}
          options={customerOptions}
          placeholder="All customers"
        />
      </div>

      {error && <p className="alert alert-error">{error}</p>}
      {loading && <p className="text-slate-600">Loading orders…</p>}

      {!loading &&
        sections.map((section) => (
          <section key={section.key} className="rounded-lg border border-rime bg-white">
            <header className="flex items-baseline justify-between gap-2 border-b border-rime px-4 py-3">
              <h3 className="text-lg font-bold text-cold">{section.label}</h3>
              <span className="text-sm text-slate-600">
                {section.orders.length} order{section.orders.length === 1 ? '' : 's'} · balance{' '}
                <strong className="text-ink">{formatCurrency(section.balance)}</strong>
              </span>
            </header>
            {section.orders.length === 0 ? (
              <p className="px-4 py-3 text-slate-600">No orders.</p>
            ) : (
              <ul className="divide-y divide-rime">
                {section.orders.map((order) => (
                  <li key={order.id}>
                    <Link to={`/orders/${order.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-frost">
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold">
                          {order.orderNumber} · {order.customerName}
                        </p>
                        <p className="text-sm text-slate-600">
                          {formatDate(order.deliveryDate)} · paid {formatCurrency(order.amountPaid)} of{' '}
                          {formatCurrency(order.totalAmount)}
                        </p>
                      </div>
                      <p className="shrink-0 text-right font-semibold">
                        {formatCurrency(Math.max(order.balanceDue, 0))}
                        <span className="block text-xs font-normal text-slate-600">balance</span>
                      </p>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}
    </section>
  );
}
