import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useOrders } from '../hooks/useOrders';
import { useRouteRuns } from '../hooks/useRouteRuns';
import { assignOrderToRun } from '../services/orderService';
import { settleWrite } from '../services/writeTracker';
import { formatDate } from '../utils/dates';
import { calcRunLoad, canAddOrderToRun, checkPayload, sortRuns } from '../utils/routeRuns';
import { QUEUED_MESSAGE, writeErrorMessage } from '../utils/writeErrors';
import LoadBar from './LoadBar';
import PayloadWarning from './PayloadWarning';

// On the order detail page: choose a Planned run for the order's delivery date.
export default function AssignToRunPanel({ order, user, onDone }) {
  const { runs, loading: runsLoading } = useRouteRuns();
  const { orders, loading: ordersLoading } = useOrders();
  const [pendingRunId, setPendingRunId] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const candidates = useMemo(() => sortRuns(runs.filter((run) => canAddOrderToRun(order, run))), [runs, order]);

  if (runsLoading || ordersLoading) return <p className="text-slate-600">Loading route runs…</p>;

  if (candidates.length === 0) {
    return (
      <p className="text-slate-600">
        No Planned runs on {formatDate(order.deliveryDate)}.{' '}
        <Link to={`/route-runs/new?date=${order.deliveryDate}`} className="font-semibold text-glacier underline">
          Create a run
        </Link>
      </p>
    );
  }

  async function assign(run) {
    setBusy(true);
    setError('');
    try {
      const outcome = await settleWrite(assignOrderToRun(order, run, user));
      setPendingRunId(null);
      onDone(outcome === 'saved' ? `Added to ${run.routeName}.` : QUEUED_MESSAGE);
    } catch (err) {
      setError(writeErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3">
      {error && (
        <p role="alert" className="alert alert-error">
          {error}
        </p>
      )}
      {candidates.map((run) => {
        const runOrders = orders.filter((o) => o.routeRunId === run.id);
        const current = calcRunLoad(runOrders, run.payloadKg);
        const after = checkPayload(runOrders, run.payloadKg, order);
        return (
          <div key={run.id} className="rounded-lg border border-rime p-3">
            <p className="font-semibold">{run.routeName}</p>
            <p className="text-sm text-slate-600">{run.vehicleName}</p>
            <div className="mt-2">
              <LoadBar load={current} compact />
            </div>
            {pendingRunId === run.id ? (
              <div className="mt-2">
                <PayloadWarning
                  load={after}
                  actionLabel="Add"
                  busy={busy}
                  onConfirm={() => assign(run)}
                  onCancel={() => setPendingRunId(null)}
                />
              </div>
            ) : (
              <button
                type="button"
                className="btn btn-primary mt-2 w-full"
                disabled={busy}
                onClick={() => (after.exceeds ? setPendingRunId(run.id) : assign(run))}
              >
                Add to this run
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}
