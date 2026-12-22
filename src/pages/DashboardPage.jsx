import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import EmptyState from '../components/EmptyState';
import LoadBar from '../components/LoadBar';
import RunStatusBadge from '../components/RunStatusBadge';
import { useAuth } from '../hooks/useAuth';
import { useOrders } from '../hooks/useOrders';
import { useRouteRuns } from '../hooks/useRouteRuns';
import { formatDate, todayISO, tomorrowISO } from '../utils/dates';
import { countDueOn, runsOn, summarizeDay } from '../utils/dashboard';
import { ORDER_STATUS_LIST } from '../utils/orderCalc';

const STATUS_TONES = {
  New: 'bg-sky-50 border-sky-200',
  Assigned: 'bg-indigo-50 border-indigo-200',
  'Out for Delivery': 'bg-amber-50 border-amber-200',
  Delivered: 'bg-emerald-50 border-emerald-200',
  Cancelled: 'bg-slate-100 border-slate-300',
};

function CountTile({ to, label, count, tone = 'bg-white border-rime' }) {
  return (
    <Link to={to} className={`flex min-h-touch flex-col justify-center rounded-lg border px-3 py-2 ${tone} hover:brightness-95`}>
      <span className="text-2xl font-bold text-cold">{count}</span>
      <span className="text-sm font-semibold text-ink">{label}</span>
    </Link>
  );
}

// Home screen: today's orders by status, today's route runs with load, and tomorrow's deliveries.
export default function DashboardPage() {
  const { profile } = useAuth();
  const { orders, loading: ordersLoading, error: ordersError } = useOrders();
  const { runs, loading: runsLoading, error: runsError } = useRouteRuns();

  const today = todayISO();
  const tomorrow = tomorrowISO();

  const summary = useMemo(() => summarizeDay(orders, today), [orders, today]);
  const todaysRuns = useMemo(() => runsOn(runs, orders, today), [runs, orders, today]);
  const dueTomorrow = useMemo(() => countDueOn(orders, tomorrow), [orders, tomorrow]);

  if (ordersLoading || runsLoading) return <p className="text-slate-600">Loading dashboard…</p>;

  return (
    <div className="space-y-5">
      <header>
        <h2 className="text-2xl font-bold text-cold">Hello, {profile.name || profile.email}</h2>
        <p className="text-slate-600">Today, {formatDate(today)}</p>
      </header>

      {(ordersError || runsError) && <p className="alert alert-error">{ordersError || runsError}</p>}

      <section className="rounded-lg border border-rime bg-white p-4">
        <div className="mb-3 flex items-baseline justify-between">
          <h3 className="text-lg font-bold text-cold">Today’s orders</h3>
          <Link to={`/orders?date=${today}`} className="text-sm font-semibold text-glacier underline">
            All {summary.total}
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {ORDER_STATUS_LIST.map((status) => (
            <CountTile
              key={status}
              to={`/orders?date=${today}&status=${encodeURIComponent(status)}`}
              label={status}
              count={summary.byStatus[status]}
              tone={STATUS_TONES[status]}
            />
          ))}
        </div>
      </section>

      <section className="rounded-lg border border-rime bg-white p-4">
        <div className="mb-3 flex items-baseline justify-between">
          <h3 className="text-lg font-bold text-cold">Route runs today</h3>
          <Link to={`/route-runs?date=${today}`} className="text-sm font-semibold text-glacier underline">
            All runs
          </Link>
        </div>
        {todaysRuns.length === 0 ? (
          <EmptyState>
            No route runs today.{' '}
            <Link to={`/route-runs/new?date=${today}`} className="font-semibold text-glacier underline">
              Create one
            </Link>
          </EmptyState>
        ) : (
          <ul className="divide-y divide-rime">
            {todaysRuns.map(({ run, load, orderCount }) => (
              <li key={run.id}>
                <Link to={`/route-runs/${run.id}`} className="block py-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold">{run.routeName}</span>
                    <RunStatusBadge status={run.status} />
                  </div>
                  <p className="text-sm text-slate-600">
                    {run.vehicleName} · {orderCount} order{orderCount === 1 ? '' : 's'}
                  </p>
                  <div className="mt-2">
                    <LoadBar load={load} compact />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="rounded-lg border border-rime bg-white p-4">
        <h3 className="mb-3 text-lg font-bold text-cold">Due tomorrow</h3>
        <CountTile to={`/orders?date=${tomorrow}`} label={`Orders for ${formatDate(tomorrow)}`} count={dueTomorrow} />
      </section>
    </div>
  );
}
