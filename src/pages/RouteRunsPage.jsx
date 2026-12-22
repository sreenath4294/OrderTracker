import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import EmptyState from '../components/EmptyState';
import FlashMessage from '../components/FlashMessage';
import LoadBar from '../components/LoadBar';
import RunStatusBadge from '../components/RunStatusBadge';
import TextField from '../components/TextField';
import { useOrders } from '../hooks/useOrders';
import { useRouteRuns } from '../hooks/useRouteRuns';
import { formatDate, isValidISODate } from '../utils/dates';
import { calcRunLoad, sortRuns } from '../utils/routeRuns';

// Daily planning: route runs, latest date first, with each run's load. Date filter kept in the URL.
export default function RouteRunsPage() {
  const { runs, loading, error } = useRouteRuns();
  const { orders } = useOrders();
  const [searchParams, setSearchParams] = useSearchParams();
  const date = isValidISODate(searchParams.get('date') ?? '') ? searchParams.get('date') : '';

  const visible = useMemo(() => sortRuns(runs.filter((run) => !date || run.date === date)), [runs, date]);

  return (
    <section>
      <FlashMessage />

      <div className="flex items-end gap-2">
        <div className="flex-1">
          <TextField
            id="run-date"
            label="Date"
            type="date"
            value={date}
            onChange={(e) => setSearchParams(e.target.value ? { date: e.target.value } : {}, { replace: true })}
          />
        </div>
        {date && (
          <button type="button" className="btn btn-secondary" onClick={() => setSearchParams({}, { replace: true })}>
            All dates
          </button>
        )}
      </div>

      <Link to={`/route-runs/new${date ? `?date=${date}` : ''}`} className="btn btn-primary mt-3 w-full">
        New route run
      </Link>

      {error && <p className="alert alert-error mt-4">{error}</p>}

      {loading ? (
        <p className="mt-6 text-slate-600">Loading route runs…</p>
      ) : visible.length === 0 ? (
        <EmptyState>{runs.length === 0 ? 'No route runs yet.' : 'No route runs on this date.'}</EmptyState>
      ) : (
        <ul className="list-card mt-4">
          {visible.map((run) => {
            const runOrders = orders.filter((order) => order.routeRunId === run.id);
            const load = calcRunLoad(runOrders, run.payloadKg);
            const activeCount = runOrders.filter((o) => o.status !== 'Cancelled').length;
            return (
              <li key={run.id}>
                <Link to={`/route-runs/${run.id}`} className="list-row">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate font-semibold">{run.routeName}</p>
                      <RunStatusBadge status={run.status} />
                    </div>
                    <p className="text-sm text-slate-600">
                      {formatDate(run.date)} · {run.vehicleName} · {run.driverName || 'No driver'} · {activeCount} order{activeCount === 1 ? '' : 's'}
                    </p>
                    <div className="mt-2">
                      <LoadBar load={load} compact />
                    </div>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
