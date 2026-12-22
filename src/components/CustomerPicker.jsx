import { useMemo, useState } from 'react';
import { matchesQuery, sortByName } from '../utils/text';

const MAX_RESULTS = 8;

/**
 * Searchable customer picker.
 * Shows active customers, plus keepId (the order's current customer) even if inactive.
 */
export default function CustomerPicker({ customers, value, onSelect, keepId, error }) {
  const selected = customers.find((c) => c.id === value);
  const [open, setOpen] = useState(!selected);
  const [query, setQuery] = useState('');

  const matches = useMemo(
    () =>
      sortByName(customers.filter((c) => c.active !== false || c.id === keepId)).filter((c) =>
        matchesQuery(query, [c.name, c.location, c.phone]),
      ),
    [customers, keepId, query],
  );

  function choose(customer) {
    onSelect(customer);
    setOpen(false);
    setQuery('');
  }

  if (selected && !open) {
    return (
      <div>
        <p className="field-label">Customer</p>
        <div className="flex items-center gap-3 rounded-lg border border-rime bg-white px-3 py-2">
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold">{selected.name}</p>
            <p className="truncate text-sm text-slate-600">{selected.location}</p>
          </div>
          <button type="button" className="btn btn-secondary shrink-0 px-3" onClick={() => setOpen(true)}>
            Change
          </button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <label htmlFor="customer-search" className="field-label">
        Customer
      </label>
      <input
        id="customer-search"
        type="search"
        autoComplete="off"
        className={`field-input ${error ? 'field-input-error' : ''}`}
        placeholder="Type a name, location or phone"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        aria-invalid={error ? 'true' : undefined}
      />
      {error && <p className="field-error">{error}</p>}

      <ul className="list-card mt-2">
        {matches.slice(0, MAX_RESULTS).map((customer) => (
          <li key={customer.id}>
            <button type="button" className="list-row w-full text-left" onClick={() => choose(customer)}>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold">{customer.name}</span>
                <span className="block truncate text-sm text-slate-600">{customer.location}</span>
              </span>
            </button>
          </li>
        ))}
        {matches.length === 0 && <li className="px-4 py-3 text-slate-600">No customers match.</li>}
        {matches.length > MAX_RESULTS && (
          <li className="px-4 py-2 text-sm text-slate-600">
            {matches.length - MAX_RESULTS} more. Keep typing to narrow the list.
          </li>
        )}
      </ul>

      {selected && (
        <button type="button" className="btn btn-secondary mt-2 w-full" onClick={() => setOpen(false)}>
          Keep {selected.name}
        </button>
      )}
    </div>
  );
}
