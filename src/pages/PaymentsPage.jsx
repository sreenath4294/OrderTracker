import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import EmptyState from '../components/EmptyState';
import SelectField from '../components/SelectField';
import TextField from '../components/TextField';
import { useCustomers } from '../hooks/useCustomers';
import { usePayments } from '../hooks/usePayments';
import { useSettings } from '../hooks/useSettings';
import { formatDate } from '../utils/dates';
import { formatCurrency } from '../utils/format';
import { filterPayments, parsePaymentFilters, sortPayments, sumAmount } from '../utils/payments';
import { itemLabel } from '../utils/settingsLists';
import { sortByName } from '../utils/text';

// All payments received, with filters kept in the URL. Latest payment first.
export default function PaymentsPage() {
  const { payments, loading, error } = usePayments();
  const { customers } = useCustomers();
  const { lists } = useSettings();
  const [searchParams, setSearchParams] = useSearchParams();

  const modeIds = useMemo(() => lists.paymentModes.map((m) => m.id), [lists.paymentModes]);
  const filters = useMemo(() => parsePaymentFilters(searchParams, modeIds), [searchParams, modeIds]);
  const visible = useMemo(() => sortPayments(filterPayments(payments, filters)), [payments, filters]);
  const total = sumAmount(visible);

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
    <section>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <TextField id="pay-filter-date" label="Date" type="date" value={filters.date} onChange={(e) => setFilter('date', e.target.value)} />
        <SelectField
          id="pay-filter-mode"
          label="Mode"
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

      {error && <p className="alert alert-error mt-4">{error}</p>}

      {loading ? (
        <p className="mt-6 text-slate-600">Loading payments…</p>
      ) : visible.length === 0 ? (
        <EmptyState>{payments.length === 0 ? 'No payments recorded yet.' : 'No payments match these filters.'}</EmptyState>
      ) : (
        <>
          <p className="mt-4 text-sm text-slate-600">
            {visible.length} payment{visible.length === 1 ? '' : 's'} · total <strong className="text-ink">{formatCurrency(total)}</strong>
          </p>
          <ul className="list-card mt-2">
            {visible.map((payment) => (
              <li key={payment.id}>
                <Link to={`/orders/${payment.orderId}`} className="list-row">
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{payment.customerName}</p>
                    <p className="text-sm text-slate-600">
                      {formatDate(payment.date)} · {itemLabel(lists.paymentModes, payment.mode)}
                      {payment.automatic ? ' · automatic' : ''}
                    </p>
                  </div>
                  <p className="shrink-0 font-semibold">{formatCurrency(payment.amount)}</p>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
