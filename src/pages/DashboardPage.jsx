import { useAuth } from '../hooks/useAuth';
import { ROLE_LABELS } from '../utils/access';

// Placeholder. The dashboard counts (orders, route runs, payload) are built in a later step.
export default function DashboardPage() {
  const { profile } = useAuth();

  return (
    <section>
      <h2 className="text-2xl font-bold text-cold">Hello, {profile.name || profile.email}</h2>
      <p className="mt-1 text-slate-600">Signed in as {ROLE_LABELS[profile.role]}.</p>
      <p className="alert alert-info mt-6">
        Order and route run counts will appear here once orders and route runs are built.
      </p>
    </section>
  );
}
