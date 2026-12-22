import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import EmptyState from '../components/EmptyState';
import FlashMessage from '../components/FlashMessage';
import SearchInput from '../components/SearchInput';
import SelectField from '../components/SelectField';
import StatusBadge from '../components/StatusBadge';
import { useCustomers } from '../hooks/useCustomers';
import { useSettings } from '../hooks/useSettings';
import { itemLabel } from '../utils/settingsLists';
import { matchesQuery, sortByName } from '../utils/text';

function isActive(customer) {
  return customer.active !== false;
}

export default function CustomersPage() {
  const { customers, loading, error } = useCustomers();
  const { lists } = useSettings();
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [showInactive, setShowInactive] = useState(false);

  // The filter lists every type, including inactive ones, so older customers can still be found.
  const typeOptions = lists.customerTypes.map((item) => ({
    value: item.id,
    label: item.active ? item.label : `${item.label} (inactive)`,
  }));

  const visible = useMemo(
    () =>
      sortByName(customers).filter(
        (customer) =>
          (showInactive || isActive(customer)) &&
          (!typeFilter || customer.customerType === typeFilter) &&
          matchesQuery(query, [customer.name, customer.location, customer.phone]),
      ),
    [customers, query, typeFilter, showInactive],
  );

  return (
    <section>
      <FlashMessage />

      <div className="flex gap-2">
        <div className="flex-1">
          <SearchInput
            id="customer-search"
            label="Search customers"
            placeholder="Name, location or phone"
            value={query}
            onChange={setQuery}
          />
        </div>
        <Link to="/customers/new" className="btn btn-primary shrink-0">
          Add
        </Link>
      </div>

      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <SelectField
          id="type-filter"
          label="Customer type"
          value={typeFilter}
          onChange={setTypeFilter}
          options={typeOptions}
          placeholder="All types"
        />
        <label className="flex min-h-touch items-center gap-3 self-end rounded-lg border border-rime bg-white px-3">
          <input
            type="checkbox"
            className="h-5 w-5 accent-cold"
            checked={showInactive}
            onChange={(e) => setShowInactive(e.target.checked)}
          />
          <span className="font-medium">Show inactive customers</span>
        </label>
      </div>

      {error && <p className="alert alert-error mt-4">{error}</p>}

      {loading ? (
        <p className="mt-6 text-slate-600">Loading customers…</p>
      ) : visible.length === 0 ? (
        <EmptyState>
          {customers.length === 0 ? 'No customers yet. Tap Add to create the first one.' : 'No customers match.'}
        </EmptyState>
      ) : (
        <ul className="list-card mt-4">
          {visible.map((customer) => (
            <li key={customer.id}>
              <Link to={`/customers/${customer.id}`} className="list-row">
                <div className="min-w-0 flex-1">
                  <p className={`truncate font-semibold ${isActive(customer) ? '' : 'text-slate-500'}`}>
                    {customer.name}
                  </p>
                  <p className="truncate text-sm text-slate-600">{customer.location}</p>
                  {customer.phone && <p className="text-sm text-slate-600">{customer.phone}</p>}
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-sm font-medium">{itemLabel(lists.customerTypes, customer.customerType)}</p>
                  {!isActive(customer) && <StatusBadge />}
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
