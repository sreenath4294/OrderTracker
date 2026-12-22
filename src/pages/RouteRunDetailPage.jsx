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
import { assignOrderToRun, markOrderDelivered, unassignOrderFromRun } from '../services/orderService';
import { completeRouteRun, dispatchRouteRun } from '../services/routeRunService';
import { settleWrite } from '../services/writeTracker';
import { formatDate } from '../utils/dates';
import { formatWeight } from '../utils/format';
import { ORDER_STATUS } from '../utils/orderCalc';
import {
  calcRunLoad,
  canAddOrderToRun,
  canCompleteRun,
  canDispatchRun,
  canEditRun,
  canMarkDelivered,
  canRemoveOrderFromRun,
  checkPayload,
  countDelivered,
  countOutForDelivery,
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
  const [confirming, setConfirming] = useState(null); // 'dispatch' | 'complete' | null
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
  const outCount = countOutForDelivery(runOrders);
  const deliveredCount = countDelivered(runOrders);
  const readyCount = runOrders.filter((o) => o.status === ORDER_STATUS.ASSIGNED).length;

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

  function deliver(order) {
    return act(order, () => markOrderDelivered(order, profile), `${order.orderNumber} marked delivered.`);
  }

  async function runAction(kind) {
    setBusyId('run');
    setActionError('');
    setMessage('');
    try {
      if (kind === 'dispatch') {
        const ids = runOrders.filter((o) => o.status !== ORDER_STATUS.CANCELLED).map((o) => o.id);
        const moved = await dispatchRouteRun(run, ids, profile);
        setMessage(`${run.routeName} dispatched. ${moved} order${moved === 1 ? '' : 's'} out for delivery.`);
      } else {
        await completeRouteRun(run, profile);
        setMessage(`${run.routeName} completed.`);
      }
      setConfirming(null);
    } catch (err) {
      setActionError(writeErrorMessage(err));
    } finally {
      setBusyId(null);
    }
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
          {formatDate(run.date)} · {run.vehicleName} · Driver: {run.driverName || 'not set'}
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
        <h3 className="mb-2 text-lg font-bold text-cold">Delivery</h3>

        {canDispatchRun(run, runOrders) && confirming !== 'dispatch' && (
          <button type="button" className="btn btn-primary w-full" onClick={() => setConfirming('dispatch')} disabled={busyId !== null}>
            Dispatch run
          </button>
        )}
        {canEditRun(run) && !canDispatchRun(run, runOrders) && (
          <p className="text-slate-600">Add a driver and at least one order to dispatch this run.</p>
        )}
        {confirming === 'dispatch' && (
          <div role="alert" className="alert alert-info space-y-2">
            <p>
              Dispatch with {readyCount} order{readyCount === 1 ? '' : 's'}? They will move to Out for Delivery. After
              dispatch the run can’t be changed.
            </p>
            <div className="flex gap-2">
              <button type="button" className="btn btn-primary flex-1" onClick={() => runAction('dispatch')} disabled={busyId !== null}>
                Dispatch
              </button>
              <button type="button" className="btn btn-secondary flex-1" onClick={() => setConfirming(null)} disabled={busyId !== null}>
                Back
              </button>
            </div>
          </div>
        )}

        {canCompleteRun(run) && (
          <div className="space-y-2">
            <p className="text-slate-600">
              {outCount} out for delivery · {deliveredCount} delivered
            </p>
            {confirming !== 'complete' ? (
              <button type="button" className="btn btn-primary w-full" onClick={() => setConfirming('complete')} disabled={busyId !== null}>
                Complete run
              </button>
            ) : (
              <div role="alert" className="alert alert-info space-y-2">
                <p>
                  {outCount > 0
                    ? `${outCount} order${outCount === 1 ? ' is' : 's are'} still out for delivery. Complete the run anyway?`
                    : 'Complete this run?'}
                </p>
                <div className="flex gap-2">
                  <button type="button" className="btn btn-primary flex-1" onClick={() => runAction('complete')} disabled={busyId !== null}>
                    Complete
                  </button>
                  <button type="button" className="btn btn-secondary flex-1" onClick={() => setConfirming(null)} disabled={busyId !== null}>
                    Back
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {run.status === 'Completed' && (
          <p className="text-slate-600">
            Completed · {deliveredCount} delivered{outCount > 0 ? ` · ${outCount} not delivered` : ''}
          </p>
        )}
      </section>

      <section className="rounded-lg border border-rime bg-white p-4">
        <h3 className="mb-2 text-lg font-bold text-cold">Orders on this run</h3>
        {onRun.length === 0 ? (
          <p className="text-slate-600">No orders yet.</p>
        ) : (
          <ul className="divide-y divide-rime">
            {onRun.map((order) => {
              const cancelled = order.status === ORDER_STATUS.CANCELLED;
              return (
                <li key={order.id} className={`py-2 ${cancelled ? 'opacity-60' : ''}`}>
                  <div className="flex items-center gap-3">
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
                      <button type="button" className="btn btn-secondary shrink-0 px-3" onClick={() => remove(order)} disabled={busyId !== null}>
                        Remove
                      </button>
                    )}
                  </div>
                  {run.status === 'Dispatched' && canMarkDelivered(order) && (
                    <button
                      type="button"
                      className="btn btn-primary mt-2 w-full"
                      onClick={() => deliver(order)}
                      disabled={busyId !== null}
                    >
                      Mark delivered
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
