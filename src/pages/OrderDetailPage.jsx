import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import ActivityTimeline from '../components/ActivityTimeline';
import AssignToRunPanel from '../components/AssignToRunPanel';
import LoadBar from '../components/LoadBar';
import OrderPayments from '../components/OrderPayments';
import FlashMessage from '../components/FlashMessage';
import { OrderStatusBadge, PaymentStatusBadge } from '../components/OrderBadges';
import RunStatusBadge from '../components/RunStatusBadge';
import SelectField from '../components/SelectField';
import TextAreaField from '../components/TextAreaField';
import { useAuth } from '../hooks/useAuth';
import { useOrder } from '../hooks/useOrder';
import { useRouteRun } from '../hooks/useRouteRun';
import { useSettings } from '../hooks/useSettings';
import { cancelOrder, changeOrderStatus, markOrderDelivered, unassignOrderFromRun } from '../services/orderService';
import { settleWrite } from '../services/writeTracker';
import { formatDate, formatDateTime } from '../utils/dates';
import { lineDescription } from '../utils/productPricing';
import { formatCurrency, formatCurrencyPrecise, formatWeight } from '../utils/format';
import {
  canCancelOrder,
  canEditOrder,
  ORDER_STATUS,
  ORDER_STATUS_LIST,
  validateCancelReason,
  validateStatusChange,
} from '../utils/orderCalc';
import { calcRunLoad, canRemoveOrderFromRun } from '../utils/routeRuns';
import { itemLabel } from '../utils/settingsLists';
import { QUEUED_MESSAGE, writeErrorMessage } from '../utils/writeErrors';

function Section({ title, children }) {
  return (
    <section className="rounded-lg border border-rime bg-white p-4">
      <h3 className="mb-3 text-lg font-bold text-cold">{title}</h3>
      {children}
    </section>
  );
}

function Row({ label, children }) {
  return (
    <div className="flex justify-between gap-4 py-1">
      <dt className="text-slate-600">{label}</dt>
      <dd className="text-right font-medium">{children}</dd>
    </div>
  );
}

export default function OrderDetailPage() {
  const { orderId } = useParams();
  const { profile } = useAuth();
  const { order, loading, error } = useOrder(orderId);
  const { lists } = useSettings();
  const { run, orders: runOrders } = useRouteRun(order?.routeRunId ?? null);
  const [assigning, setAssigning] = useState(false);

  const [cancelling, setCancelling] = useState(false);
  const [reason, setReason] = useState('');
  const [reasonError, setReasonError] = useState('');
  const [actionError, setActionError] = useState('');
  const [actionNotice, setActionNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [changingStatus, setChangingStatus] = useState(false);
  const [newStatus, setNewStatus] = useState('');
  const [statusReason, setStatusReason] = useState('');
  const [statusError, setStatusError] = useState('');

  if (loading) return <p className="text-slate-600">Loading order…</p>;
  if (error) return <p className="alert alert-error">{error}</p>;
  if (!order) return <p className="alert alert-error">This order was not found.</p>;

  async function handleStatusChange(event) {
    event.preventDefault();
    const problem = validateStatusChange(order.status, newStatus, statusReason);
    setStatusError(problem);
    if (problem) return;
    setBusy(true);
    setActionError('');
    try {
      const outcome = await settleWrite(changeOrderStatus(order, newStatus, statusReason.trim(), profile));
      setChangingStatus(false);
      setNewStatus('');
      setStatusReason('');
      setActionNotice(outcome === 'saved' ? `Status changed to ${newStatus}.` : QUEUED_MESSAGE);
    } catch (err) {
      setActionError(writeErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function handleCancel(event) {
    event.preventDefault();
    const problem = validateCancelReason(reason);
    setReasonError(problem);
    if (problem) return;
    setBusy(true);
    setActionError('');
    try {
      const outcome = await settleWrite(cancelOrder(order, reason.trim(), profile));
      setCancelling(false);
      setReason('');
      setActionNotice(outcome === 'saved' ? `${order.orderNumber} cancelled.` : QUEUED_MESSAGE);
    } catch (err) {
      setActionError(writeErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  const cancelled = !canCancelOrder(order);

  async function handleRemoveFromRun() {
    setBusy(true);
    setActionError('');
    try {
      const outcome = await settleWrite(unassignOrderFromRun(order, run, profile));
      setActionNotice(outcome === 'saved' ? `Removed from ${run.routeName}.` : QUEUED_MESSAGE);
    } catch (err) {
      setActionError(writeErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function handleMarkDelivered() {
    setBusy(true);
    setActionError('');
    try {
      const outcome = await settleWrite(markOrderDelivered(order, profile));
      setActionNotice(outcome === 'saved' ? `${order.orderNumber} marked delivered.` : QUEUED_MESSAGE);
    } catch (err) {
      setActionError(writeErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  function handleAssigned(message) {
    setAssigning(false);
    setActionNotice(message);
  }

  return (
    <div className="space-y-4">
      <FlashMessage />
      {actionNotice && (
        <p role="status" className="alert alert-success">
          {actionNotice}
        </p>
      )}

      <header>
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-2xl font-bold text-cold">{order.orderNumber}</h2>
          <OrderStatusBadge status={order.status} />
          <PaymentStatusBadge status={order.paymentStatus} />
        </div>
        <p className="mt-1 text-lg font-semibold">{order.customerName}</p>
        <p className="text-slate-600">Delivery {formatDate(order.deliveryDate)}</p>
      </header>

      {cancelled && (
        <p className="alert alert-info">
          This order is cancelled{order.cancelReason ? `: ${order.cancelReason}` : '.'} It stays in the history and is
          left out of route run loads.
        </p>
      )}

      {canEditOrder(order) && (
        <Link to={`/orders/${order.id}/edit`} className="btn btn-primary w-full">
          Edit order
        </Link>
      )}

      <Section title="Products">
        <ul className="divide-y divide-rime">
          {(order.items ?? []).map((item, index) => (
            <li key={index} className="flex justify-between gap-3 py-2">
              <div className="min-w-0">
                <p className="font-semibold">{item.productName}</p>
                <p className="text-sm text-slate-600">
                  {lineDescription(item)}
                </p>
              </div>
              <div className="shrink-0 text-right">
                <p className="font-semibold">{formatCurrencyPrecise(item.lineTotal)}</p>
                <p className="text-sm text-slate-600">{formatWeight(item.lineWeight)}</p>
              </div>
            </li>
          ))}
        </ul>
        <dl className="mt-2 border-t border-rime pt-2">
          <Row label="Total weight">{formatWeight(order.totalWeight)}</Row>
          {Number(order.taxAmount) > 0 && <Row label="Tax">{formatCurrency(order.taxAmount)}</Row>}
          <Row label="Total">{formatCurrency(order.totalAmount)}</Row>
        </dl>
      </Section>

      <Section title="Payment">
        <dl>
          <Row label="Payment mode">{itemLabel(lists.paymentModes, order.paymentMode)}</Row>
          <Row label="Total">{formatCurrency(order.totalAmount)}</Row>
          <Row label="Paid">{formatCurrency(order.amountPaid)}</Row>
          <Row label={order.balanceDue < 0 ? 'Credit to customer' : 'Balance due'}>
            <span className="text-lg font-bold text-cold">{formatCurrency(Math.abs(order.balanceDue))}</span>
          </Row>
        </dl>
        <div className="mt-4 border-t border-rime pt-4">
          <OrderPayments order={order} user={profile} />
        </div>
      </Section>

      <Section title="Route run">
        {order.routeRunId && run ? (
          <div className="space-y-3">
            <Link to={`/route-runs/${run.id}`} className="block rounded-lg border border-rime p-3 hover:bg-frost">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold">{run.routeName}</span>
                <RunStatusBadge status={run.status} />
              </div>
              <p className="text-sm text-slate-600">
                {formatDate(run.date)} · {run.vehicleName}
              </p>
              <div className="mt-2">
                <LoadBar load={calcRunLoad(runOrders, run.payloadKg)} compact />
              </div>
            </Link>
            {canRemoveOrderFromRun(order, run) && (
              <button type="button" className="btn btn-secondary w-full" onClick={handleRemoveFromRun} disabled={busy}>
                Remove from run
              </button>
            )}
          </div>
        ) : order.routeRunId ? (
          <p className="text-slate-600">Loading route run…</p>
        ) : order.status === ORDER_STATUS.NEW ? (
          assigning ? (
            <div className="space-y-3">
              <AssignToRunPanel order={order} user={profile} onDone={handleAssigned} />
              <button type="button" className="btn btn-secondary w-full" onClick={() => setAssigning(false)}>
                Close
              </button>
            </div>
          ) : (
            <>
              <p className="mb-2 text-slate-600">Not on a route run.</p>
              <button type="button" className="btn btn-primary w-full" onClick={() => setAssigning(true)}>
                Assign to route run
              </button>
            </>
          )
        ) : (
          <p className="text-slate-600">Not on a route run.</p>
        )}
        {order.status === ORDER_STATUS.OUT_FOR_DELIVERY && (
          <button type="button" className="btn btn-primary mt-3 w-full" onClick={handleMarkDelivered} disabled={busy}>
            Mark delivered
          </button>
        )}
        {actionError && !cancelling && (
          <p role="alert" className="alert alert-error mt-3">
            {actionError}
          </p>
        )}
      </Section>

      <Section title="Details">
        <dl>
          {order.notes && <Row label="Notes">{order.notes}</Row>}
          <Row label="Created">
            {order.createdBy?.name} · {formatDateTime(order.createdAt)}
          </Row>
          <Row label="Last updated">
            {order.updatedBy?.name} · {formatDateTime(order.updatedAt)}
          </Row>
        </dl>
      </Section>

      <Section title="Activity">
        <ActivityTimeline orderId={order.id} />
      </Section>

      {!cancelled && (
        <section className="rounded-lg border border-rime bg-white p-4">
          <h3 className="mb-2 text-lg font-bold text-cold">Status</h3>
          {changingStatus ? (
            <form onSubmit={handleStatusChange} noValidate className="space-y-3">
              <SelectField
                id="new-status"
                label="New status"
                value={newStatus}
                onChange={(value) => {
                  setNewStatus(value);
                  setStatusError('');
                }}
                options={ORDER_STATUS_LIST.filter((s) => s !== order.status && s !== ORDER_STATUS.CANCELLED).map((s) => ({ value: s, label: s }))}
                placeholder="Choose a status…"
              />
              <TextAreaField
                id="status-reason"
                label="Reason"
                rows={2}
                value={statusReason}
                onChange={(e) => {
                  setStatusReason(e.target.value);
                  setStatusError('');
                }}
                error={statusError}
              />
              <div className="flex gap-2">
                <button type="submit" className="btn btn-primary flex-1" disabled={busy}>
                  Save status
                </button>
                <button
                  type="button"
                  className="btn btn-secondary flex-1"
                  onClick={() => {
                    setChangingStatus(false);
                    setStatusError('');
                  }}
                  disabled={busy}
                >
                  Cancel
                </button>
              </div>
            </form>
          ) : (
            <button type="button" className="btn btn-secondary w-full" onClick={() => setChangingStatus(true)}>
              Change status manually
            </button>
          )}
          <p className="field-hint">Use this to correct a status. Every change is recorded in the activity log.</p>
        </section>
      )}

      {!cancelled && (
        <section className="rounded-lg border border-red-200 bg-white p-4">
          {cancelling ? (
            <form onSubmit={handleCancel} noValidate className="space-y-3">
              <TextAreaField
                id="cancel-reason"
                label={`Why is ${order.orderNumber} being cancelled?`}
                value={reason}
                onChange={(e) => {
                  setReason(e.target.value);
                  setReasonError('');
                }}
                error={reasonError}
                autoFocus
              />
              {actionError && (
                <p role="alert" className="alert alert-error">
                  {actionError}
                </p>
              )}
              <div className="flex gap-2">
                <button type="submit" className="btn flex-1 bg-red-700 text-white hover:bg-red-800" disabled={busy}>
                  {busy ? 'Cancelling…' : 'Cancel order'}
                </button>
                <button
                  type="button"
                  className="btn btn-secondary flex-1"
                  onClick={() => {
                    setCancelling(false);
                    setReasonError('');
                  }}
                  disabled={busy}
                >
                  Keep order
                </button>
              </div>
            </form>
          ) : (
            <>
              <button type="button" className="btn w-full border border-red-300 text-red-700 hover:bg-red-50" onClick={() => setCancelling(true)}>
                Cancel order…
              </button>
              <p className="field-hint">The order stays in the history. A reason is required.</p>
            </>
          )}
        </section>
      )}
    </div>
  );
}
