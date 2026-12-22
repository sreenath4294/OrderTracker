import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import EmptyState from '../components/EmptyState';
import FlashMessage from '../components/FlashMessage';
import { OrderStatusBadge, PaymentStatusBadge } from '../components/OrderBadges';
import SelectField from '../components/SelectField';
import TextField from '../components/TextField';
import { useCustomers } from '../hooks/useCustomers';
import { useOrders } from '../hooks/useOrders';
import { useRouteRuns } from '../hooks/useRouteRuns';
import { formatDate } from '../utils/dates';
import { formatCurrency, formatWeight } from '../utils/format';
import { ORDER_STATUS, ORDER_STATUS_LIST, PAYMENT_STATUS_LIST } from '../utils/orderCalc';
import {
  filterOrders,
  filtersToParams,
  hasActiveFilters,
  parseOrderFilters,
  sortOrders,
  sumWeight,
} from '../utils/orderFilters';
import { sortRuns } from '../utils/routeRuns';
import { sortByName } from '../utils/text';

const STATUS_OPTIONS = ORDER_STATUS_LIST.map((status) => ({ value: status, label: status }));
const PAYMENT_OPTIONS = PAYMENT_STATUS_LIST.map((status) => ({ value: status, label: status }));

// Live order list: latest delivery date first. Filters are kept in the URL.
export default function OrdersPage() {
  const { orders, loading, error } = useOrders();
  const { customers } = useCustomers();
  const { runs } = useRouteRuns();
  const [searchParams, setSearchParams] = useSearchParams();
  const filters = useMemo(() => parseOrderFilters(searchParams), [searchParams]);
  const filtering = hasActiveFilters(filters);
  const [showFilters, setShowFilters] = useState(filtering);

  const customerOptions = useMemo(
    () =>
      sortByName(customers).map((c) => ({ value: c.id, label: c.active === false ? `${c.name} (inactive)` : c.name })),
    [customers],
  );

  const runOptions = useMemo(
    () => sortRuns(runs).map((run) => ({ value: run.id, label: `${run.routeName} · ${formatDate(run.date)}` })),
    [runs],
  );

  const visible = useMemo(() => sortOrders(filterOrders(orders, filters)), [orders, filters]);
  const totalWeight = sumWeight(visible);

  function setFilter(key, value) {
    setSearchParams(filtersToParams({ ...filters, [key]: value }), { replace: true });
  }

  function clearFilters() {
    setSearchParams({}, { replace: true });
  }

  return (
    <section>
      <FlashMessage />

      <div className="flex gap-2">
        <button
          type="button"
          className="btn btn-secondary flex-1"
          onClick={() => setShowFilters((shown) => !shown)}
          aria-expanded={showFilters}
        >
          {showFilters ? 'Hide filters' : filtering ? 'Filters (on)' : 'Filters'}
        </button>
        <Link to="/orders/new" className="btn btn-primary flex-1">
          New order
        </Link>
      </div>

      {showFilters && (
        <div className="mt-3 space-y-3 rounded-lg border border-rime bg-white p-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <TextField
              id="filter-date"
              label="Delivery date"
              type="date"
              value={filters.date}
              onChange={(e) => setFilter('date', e.target.value)}
            />
            <SelectField
              id="filter-status"
              label="Status"
              value={filters.status}
              onChange={(value) => setFilter('status', value)}
              options={STATUS_OPTIONS}
              placeholder="All statuses"
            />
            <SelectField
              id="filter-customer"
              label="Customer"
              value={filters.customer}
              onChange={(value) => setFilter('customer', value)}
              options={customerOptions}
              placeholder="All customers"
            />
            <SelectField
              id="filter-payment"
              label="Payment"
              value={filters.payment}
              onChange={(value) => setFilter('payment', value)}
              options={PAYMENT_OPTIONS}
              placeholder="All payment statuses"
            />
            <SelectField
              id="filter-run"
              label="Route run"
              value={filters.run}
              onChange={(value) => setFilter('run', value)}
              options={runOptions}
              placeholder="All route runs"
            />
          </div>
          {filtering && (
            <button type="button" className="btn btn-secondary w-full" onClick={clearFilters}>
              Clear filters
            </button>
          )}
        </div>
      )}

      {error && <p className="alert alert-error mt-4">{error}</p>}

      {loading ? (
        <p className="mt-6 text-slate-600">Loading orders…</p>
      ) : visible.length === 0 ? (
        <EmptyState>
          {orders.length === 0 ? 'No orders yet. Tap New order to create the first one.' : 'No orders match these filters.'}
        </EmptyState>
      ) : (
        <>
          <p className="mt-4 text-sm text-slate-600">
            {visible.length} order{visible.length === 1 ? '' : 's'} · {formatWeight(totalWeight)} (excluding cancelled)
          </p>
          <ul className="list-card mt-2">
            {visible.map((order) => {
              const cancelled = order.status === ORDER_STATUS.CANCELLED;
              return (
                <li key={order.id}>
                  <Link to={`/orders/${order.id}`} className={`list-row ${cancelled ? 'opacity-70' : ''}`}>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold">
                        {order.orderNumber} · <span className="font-medium">{order.customerName}</span>
                      </p>
                      <p className="text-sm text-slate-600">
                        {formatDate(order.deliveryDate)} · {formatWeight(order.totalWeight)}
                      </p>
                      <div className="mt-1 flex flex-wrap gap-1">
                        <OrderStatusBadge status={order.status} />
                        <PaymentStatusBadge status={order.paymentStatus} />
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="font-semibold">{formatCurrency(order.totalAmount)}</p>
                      {order.balanceDue > 0 && order.balanceDue < order.totalAmount && (
                        <p className="text-sm text-slate-600">{formatCurrency(order.balanceDue)} due</p>
                      )}
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </section>
  );
}
