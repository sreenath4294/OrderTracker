import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import ActiveFilter, { matchesActiveFilter } from '../components/ActiveFilter';
import EmptyState from '../components/EmptyState';
import FlashMessage from '../components/FlashMessage';
import SearchInput from '../components/SearchInput';
import StatusBadge from '../components/StatusBadge';
import { useVehicles } from '../hooks/useVehicles';
import { formatWeight } from '../utils/format';
import { matchesQuery, sortByName } from '../utils/text';

// Admin only (enforced by the route).
export default function VehiclesPage() {
  const { vehicles, loading, error } = useVehicles();
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('active');

  const visible = useMemo(
    () =>
      sortByName(vehicles).filter(
        (vehicle) => matchesActiveFilter(vehicle, status) && matchesQuery(query, [vehicle.name, vehicle.number]),
      ),
    [vehicles, query, status],
  );

  return (
    <section>
      <FlashMessage />

      <div className="flex gap-2">
        <div className="flex-1">
          <SearchInput
            id="vehicle-search"
            label="Search vehicles"
            placeholder="Name or number"
            value={query}
            onChange={setQuery}
          />
        </div>
        <Link to="/vehicles/new" className="btn btn-primary shrink-0">
          Add
        </Link>
      </div>

      <div className="mt-3">
        <ActiveFilter value={status} onChange={setStatus} />
      </div>

      {error && <p className="alert alert-error mt-4">{error}</p>}

      {loading ? (
        <p className="mt-6 text-slate-600">Loading vehicles…</p>
      ) : visible.length === 0 ? (
        <EmptyState>
          {vehicles.length === 0 ? 'No vehicles yet. Tap Add to create the first one.' : 'No vehicles match.'}
        </EmptyState>
      ) : (
        <ul className="list-card mt-4">
          {visible.map((vehicle) => {
            const active = vehicle.active !== false;
            return (
              <li key={vehicle.id}>
                <Link to={`/vehicles/${vehicle.id}`} className="list-row">
                  <div className="min-w-0 flex-1">
                    <p className={`truncate font-semibold ${active ? '' : 'text-slate-500'}`}>{vehicle.name}</p>
                    <p className="text-sm text-slate-600">{vehicle.number || 'No registration number'}</p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="font-semibold">{formatWeight(vehicle.payloadKg)}</p>
                    <p className="text-sm text-slate-600">max load</p>
                    {!active && <StatusBadge />}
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
