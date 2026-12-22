import SettingsListEditor from '../components/SettingsListEditor';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { useSettings } from '../hooks/useSettings';
import { SETTINGS_LISTS } from '../utils/settingsLists';

// Admin only (enforced by the route). Edits the customer type, billing type and payment mode lists.
export default function SettingsPage() {
  const { lists, loading, error } = useSettings();
  const online = useOnlineStatus();

  if (loading) return <p className="text-slate-600">Loading settings…</p>;

  return (
    <section className="space-y-5">
      <p className="text-slate-600">
        Deactivated items disappear from dropdowns but stay on existing records. Renaming an item changes the
        name everywhere.
      </p>
      {!online && <p className="alert alert-info">Settings can only be changed while online.</p>}
      {error && <p className="alert alert-error">{error}</p>}
      {SETTINGS_LISTS.map((config) => (
        <SettingsListEditor key={config.key} config={config} items={lists[config.key] ?? []} online={online} />
      ))}
    </section>
  );
}
