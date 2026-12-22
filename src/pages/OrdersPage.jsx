import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import EmptyState from '../components/EmptyState';
import FlashMessage from '../components/FlashMessage';
import { useOrders } from '../hooks/useOrders';
import { formatDate } from '../utils/dates';
import { formatCurrency, formatWeight } from '../utils/format';

// TEMPORARY list for step 4 testing. Step 5 replaces it with the full list
// (sorting by delivery date, filters, badges) and an order detail page.
function createdMillis(order) {
  return order.createdAt?.toMillis?.() ?? Number.MAX_SAFE_INTEGER; // just-created orders first
}

export default function OrdersPage() {
  const { orders, loading, error } = useOrders();
  const sorted = useMemo(() => [...orders].sort((a, b) => createdMillis(b) - createdMillis(a)), [orders]);

  return (
    <section>
      <FlashMessage />
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm text-slate-600">Newest first. Filters come in step 5.</p>
        <Link to="/orders/new" className="btn btn-primary shrink-0">
          New order
        </Link>
      </div>

      {error && <p className="alert alert-error mt-4">{error}</p>}

      {loading ? (
        <p className="mt-6 text-slate-600">Loading orders…</p>
      ) : sorted.length === 0 ? (
        <EmptyState>No orders yet. Tap New order to create the first one.</EmptyState>
      ) : (
        <ul className="list-card mt-4">
          {sorted.map((order) => (
            <li key={order.id}>
              <Link to={`/orders/${order.id}/edit`} className="list-row">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">
                    {order.orderNumber} · <span className="font-medium">{order.customerName}</span>
                  </p>
                  <p className="text-sm text-slate-600">
                    {formatDate(order.deliveryDate)} · {order.status} · {formatWeight(order.totalWeight)}
                  </p>
                </div>
                <p className="shrink-0 font-semibold">{formatCurrency(order.totalAmount)}</p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
