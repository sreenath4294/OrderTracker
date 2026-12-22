import { Link, useParams } from 'react-router-dom';
import { OrderStatusBadge, PaymentStatusBadge } from '../components/OrderBadges';
import { useCustomerPayments } from '../hooks/usePayments';
import { useCustomers } from '../hooks/useCustomers';
import { useOrders } from '../hooks/useOrders';
import { useSettings } from '../hooks/useSettings';
import { formatDate } from '../utils/dates';
import { formatCurrency } from '../utils/format';
import { sortOrders } from '../utils/orderFilters';
import { calcCustomerAccount, sortPayments } from '../utils/payments';
import { itemLabel } from '../utils/settingsLists';

function Row({ label, children, emphasis = false }) {
  return (
    <div className="flex justify-between gap-4 py-1">
      <dt className="text-slate-600">{label}</dt>
      <dd className={`text-right ${emphasis ? 'text-lg font-bold text-cold' : 'font-medium'}`}>{children}</dd>
    </div>
  );
}

// A customer's account: totals across their orders and every payment they have made.
export default function CustomerAccountPage() {
  const { customerId } = useParams();
  const { customers, loading: customersLoading } = useCustomers();
  const { orders, loading: ordersLoading } = useOrders();
  const { payments, loading: paymentsLoading, error } = useCustomerPayments(customerId);
  const { lists } = useSettings();

  if (customersLoading || ordersLoading || paymentsLoading) return <p className="text-slate-600">Loading account…</p>;

  const customer = customers.find((c) => c.id === customerId);
  if (!customer) return <p className="alert alert-error">This customer was not found.</p>;

  const customerOrders = sortOrders(orders.filter((o) => o.customerId === customerId));
  const customerPayments = sortPayments(payments);
  const account = calcCustomerAccount(customerOrders, customerPayments);
  const orderNumberById = Object.fromEntries(orders.map((o) => [o.id, o.orderNumber]));

  return (
    <div className="space-y-4">
      <header>
        <h2 className="text-2xl font-bold text-cold">{customer.name}</h2>
        <p className="text-slate-600">
          {customer.location} · {itemLabel(lists.customerTypes, customer.customerType)} ·{' '}
          {itemLabel(lists.billingTypes, customer.billingType)}
        </p>
        <Link to={`/customers/${customer.id}`} className="text-sm font-semibold text-glacier underline">
          Edit customer
        </Link>
      </header>

      {error && <p className="alert alert-error">{error}</p>}

      <section className="rounded-lg border border-rime bg-white p-4">
        <h3 className="mb-2 text-lg font-bold text-cold">Account</h3>
        <dl>
          <Row label="Billed (excluding cancelled)">{formatCurrency(account.billed)}</Row>
          <Row label="Paid">{formatCurrency(account.paid)}</Row>
          {account.paidOnCancelled > 0 && <Row label="Paid on cancelled orders">{formatCurrency(account.paidOnCancelled)}</Row>}
          <Row label="Outstanding" emphasis>{formatCurrency(account.outstanding)}</Row>
          {account.credit > 0 && <Row label="Credit owed to customer">{formatCurrency(account.credit)}</Row>}
        </dl>
      </section>

      <section className="rounded-lg border border-rime bg-white p-4">
        <h3 className="mb-2 text-lg font-bold text-cold">Orders</h3>
        {customerOrders.length === 0 ? (
          <p className="text-slate-600">No orders yet.</p>
        ) : (
          <ul className="divide-y divide-rime">
            {customerOrders.map((order) => (
              <li key={order.id}>
                <Link to={`/orders/${order.id}`} className="flex items-center gap-3 py-2">
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">
                      {order.orderNumber} · {formatDate(order.deliveryDate)}
                    </p>
                    <div className="mt-1 flex flex-wrap gap-1">
                      <OrderStatusBadge status={order.status} />
                      <PaymentStatusBadge status={order.paymentStatus} />
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="font-semibold">{formatCurrency(order.totalAmount)}</p>
                    <p className="text-sm text-slate-600">{formatCurrency(order.balanceDue)} balance</p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="rounded-lg border border-rime bg-white p-4">
        <h3 className="mb-2 text-lg font-bold text-cold">Payments</h3>
        {customerPayments.length === 0 ? (
          <p className="text-slate-600">No payments yet.</p>
        ) : (
          <ul className="divide-y divide-rime">
            {customerPayments.map((payment) => (
              <li key={payment.id} className="py-2">
                <Link to={`/orders/${payment.orderId}`} className="flex justify-between gap-3">
                  <div>
                    <p className="font-semibold">
                      {formatDate(payment.date)} · {itemLabel(lists.paymentModes, payment.mode)}
                    </p>
                    <p className="text-sm text-slate-600">
                      {orderNumberById[payment.orderId] ?? 'Order'}
                      {payment.automatic ? ' · automatic' : ''}
                    </p>
                  </div>
                  <p className="font-semibold">{formatCurrency(payment.amount)}</p>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
