import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import ActiveFilter, { matchesActiveFilter } from '../components/ActiveFilter';
import EmptyState from '../components/EmptyState';
import FlashMessage from '../components/FlashMessage';
import SearchInput from '../components/SearchInput';
import StatusBadge from '../components/StatusBadge';
import { useAuth } from '../hooks/useAuth';
import { useStaff } from '../hooks/useStaff';
import { ROLE_LABELS } from '../utils/access';
import { matchesQuery, sortByName } from '../utils/text';

// Admin only (enforced by the route).
export default function StaffPage() {
  const { profile } = useAuth();
  const { staff, loading, error } = useStaff();
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('active');

  const visible = useMemo(
    () =>
      sortByName(staff).filter(
        (member) =>
          matchesActiveFilter(member, status) && matchesQuery(query, [member.name, member.email, member.phone]),
      ),
    [staff, query, status],
  );

  return (
    <section>
      <FlashMessage />

      <div className="flex gap-2">
        <div className="flex-1">
          <SearchInput id="staff-search" label="Search staff" placeholder="Name, email or phone" value={query} onChange={setQuery} />
        </div>
        <Link to="/staff/new" className="btn btn-primary shrink-0">
          Add
        </Link>
      </div>

      <div className="mt-3">
        <ActiveFilter value={status} onChange={setStatus} />
      </div>

      {error && <p className="alert alert-error mt-4">{error}</p>}

      {loading ? (
        <p className="mt-6 text-slate-600">Loading staff…</p>
      ) : visible.length === 0 ? (
        <EmptyState>No staff match.</EmptyState>
      ) : (
        <ul className="list-card mt-4">
          {visible.map((member) => {
            const active = member.active === true;
            return (
              <li key={member.id}>
                <Link to={`/staff/${member.id}`} className="list-row">
                  <div className="min-w-0 flex-1">
                    <p className={`truncate font-semibold ${active ? '' : 'text-slate-500'}`}>
                      {member.name || '(no name)'}
                      {member.id === profile.id && <span className="ml-2 text-sm font-medium text-glacier">You</span>}
                    </p>
                    <p className="truncate text-sm text-slate-600">{member.email}</p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-sm font-semibold">{ROLE_LABELS[member.role] ?? 'No valid role'}</p>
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
