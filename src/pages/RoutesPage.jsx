import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import ActiveFilter, { matchesActiveFilter } from '../components/ActiveFilter';
import EmptyState from '../components/EmptyState';
import FlashMessage from '../components/FlashMessage';
import SearchInput from '../components/SearchInput';
import StatusBadge from '../components/StatusBadge';
import { useRoutes } from '../hooks/useRoutes';
import { matchesQuery, sortByName } from '../utils/text';

// Route masters (reusable delivery areas). Office and admin.
export default function RoutesPage() {
  const { routes, loading, error } = useRoutes();
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('active');

  const visible = useMemo(
    () =>
      sortByName(routes).filter(
        (route) => matchesActiveFilter(route, status) && matchesQuery(query, [route.name, route.notes]),
      ),
    [routes, query, status],
  );

  return (
    <section>
      <FlashMessage />

      <div className="flex gap-2">
        <div className="flex-1">
          <SearchInput id="route-search" label="Search routes" placeholder="Search routes" value={query} onChange={setQuery} />
        </div>
        <Link to="/routes/new" className="btn btn-primary shrink-0">
          Add
        </Link>
      </div>

      <div className="mt-3">
        <ActiveFilter value={status} onChange={setStatus} />
      </div>

      {error && <p className="alert alert-error mt-4">{error}</p>}

      {loading ? (
        <p className="mt-6 text-slate-600">Loading routes…</p>
      ) : visible.length === 0 ? (
        <EmptyState>{routes.length === 0 ? 'No routes yet. Tap Add to create the first one.' : 'No routes match.'}</EmptyState>
      ) : (
        <ul className="list-card mt-4">
          {visible.map((route) => {
            const active = route.active !== false;
            return (
              <li key={route.id}>
                <Link to={`/routes/${route.id}`} className="list-row">
                  <div className="min-w-0 flex-1">
                    <p className={`truncate font-semibold ${active ? '' : 'text-slate-500'}`}>{route.name}</p>
                    {route.notes && <p className="truncate text-sm text-slate-600">{route.notes}</p>}
                  </div>
                  {!active && <StatusBadge />}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
