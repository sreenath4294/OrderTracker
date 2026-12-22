import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import FlashMessage from '../components/FlashMessage';
import LoadBar from '../components/LoadBar';
import { OrderStatusBadge } from '../components/OrderBadges';
import PayloadWarning from '../components/PayloadWarning';
import RunStatusBadge from '../components/RunStatusBadge';
import { useAuth } from '../hooks/useAuth';
import { useOrders } from '../hooks/useOrders';
import { useRouteRun } from '../hooks/useRouteRun';
import { assignOrderToRun, unassignOrderFromRun } from '../services/orderService';
import { settleWrite } from '../services/writeTracker';
import { formatDate } from '../utils/dates';
import { formatWeight } from '../utils/format';
import { ORDER_STATUS } from '../utils/orderCalc';
import {
  calcRunLoad,
  canAddOrderToRun,
  canEditRun,
  canRemoveOrderFromRun,
  checkPayload,
  sortByOrderNumber,
} from '../utils/routeRuns';
import { QUEUED_MESSAGE, writeErrorMessage } from '../utils/writeErrors';

export default function RouteRunDetailPage() {
  const { runId } = useParams();
  const { profile } = useAuth();
  const { run, orders: runOrders, loading, error } = useRouteRun(runId);
  const { orders: allOrders } = useOrders();

  const [pendingOrderId, setPendingOrderId] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [message, setMessage] = useState('');
  const [actionError, setActionError] = useState('');

  const candidates = useMemo(
    () => (run ? sortByOrderNumber(allOrders.filter((order) => canAddOrderToRun(order, run))) : []),
    [allOrders, run],
  );

  if (loading) return <p className="text-slate-600">Loading route run…</p>;
  if (error) return <p className="alert alert-error">{error}</p>;
  if (!run) return <p className="alert alert-error">This route run was not found.</p>;

  const load = calcRunLoad(runOrders, run.payloadKg);
  const onRun = sortByOrderNumber(runOrders);

  async function act(order, write, successText) {
    setBusyId(order.id);
    setActionError('');
    setMessage('');
    try {
      const outcome = await settleWrite(write());
      setPendingOrderId(null);
      setMessage(outcome === 'saved' ? successText : QUEUED_MESSAGE);
    } catch (err) {
      setActionError(writeErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  }

  function add(order) {
    return act(order, () => assignOrderToRun(order, run, profile), `${order.orderNumber} added.`);
  }

  function remove(order) {
    return act(order, () => unassignOrderFromRun(order, run, profile), `${order.orderNumber} removed.`);
  }

  return (
    <div className="space-y-4">
      <FlashMessage />
      {message && (
        <p role="status" className="alert alert-success">
          {message}
        </p>
      )}
      {actionError && (
        <p role="alert" className="alert alert-error">
          {actionError}
        </p>
      )}

      <header>
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-2xl font-bold text-cold">{run.routeName}</h2>
          <RunStatusBadge status={run.status} />
        </div>
        <p className="text-slate-600">
          {formatDate(run.date)} · {run.vehicleName}
        </p>
      </header>

      <section className="rounded-lg border border-rime bg-white p-4">
        <h3 className="mb-2 text-lg font-bold text-cold">Load</h3>
        <LoadBar load={load} />
      </section>

      {canEditRun(run) && (
        <Link to={`/route-runs/${run.id}/edit`} className="btn btn-secondary w-full">
          Edit run
        </Link>
      )}

      <section className="rounded-lg border border-rime bg-white p-4">
        <div className="mb-2 flex items-center justify-between">
          <h3 className="text-lg font-bold text-cold">Orders on this run</h3>
          {onRun.length > 0 && (
            <Link to={`/orders?run=${run.id}`} className="text-sm font-semibold text-glacier underline">
              Open in Orders
            </Link>
          )}
        </div>
        {onRun.length === 0 ? (
          <p className="text-slate-600">No orders yet.</p>
        ) : (
          <ul className="divide-y divide-rime">
            {onRun.map((order) => {
              const cancelled = order.status === ORDER_STATUS.CANCELLED;
              return (
                <li key={order.id} className={`flex items-center gap-3 py-2 ${cancelled ? 'opacity-60' : ''}`}>
                  <Link to={`/orders/${order.id}`} className="min-w-0 flex-1">
                    <p className={`truncate font-semibold ${cancelled ? 'line-through' : ''}`}>
                      {order.orderNumber} · {order.customerName}
                    </p>
                    <p className="flex flex-wrap items-center gap-2 text-sm text-slate-600">
                      {formatWeight(order.totalWeight)}
                      {cancelled && ' (not counted)'}
                      <OrderStatusBadge status={order.status} />
                    </p>
                  </Link>
                  {canRemoveOrderFromRun(order, run) && (
                    <button
                      type="button"
                      className="btn btn-secondary shrink-0 px-3"
                      onClick={() => remove(order)}
                      disabled={busyId !== null}
                    >
                      Remove
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {canEditRun(run) && (
        <section className="rounded-lg border border-rime bg-white p-4">
          <h3 className="mb-1 text-lg font-bold text-cold">Add orders</h3>
          <p className="mb-2 text-sm text-slate-600">New orders for {formatDate(run.date)} not on any run.</p>
          {candidates.length === 0 ? (
            <p className="text-slate-600">No orders to add.</p>
          ) : (
            <ul className="divide-y divide-rime">
              {candidates.map((order) => {
                const after = checkPayload(runOrders, run.payloadKg, order);
                return (
                  <li key={order.id} className="py-2">
                    <div className="flex items-center gap-3">
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold">
                          {order.orderNumber} · {order.customerName}
                        </p>
                        <p className={`text-sm ${after.exceeds ? 'font-semibold text-red-700' : 'text-slate-600'}`}>
                          {formatWeight(order.totalWeight)} → load {after.percent}%
                        </p>
                      </div>
                      {pendingOrderId !== order.id && (
                        <button
                          type="button"
                          className="btn btn-primary shrink-0 px-4"
                          disabled={busyId !== null}
                          onClick={() => (after.exceeds ? setPendingOrderId(order.id) : add(order))}
                        >
                          Add
                        </button>
                      )}
                    </div>
                    {pendingOrderId === order.id && (
                      <div className="mt-2">
                        <PayloadWarning
                          load={after}
                          actionLabel="Add"
                          busy={busyId !== null}
                          onConfirm={() => add(order)}
                          onCancel={() => setPendingOrderId(null)}
                        />
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}
