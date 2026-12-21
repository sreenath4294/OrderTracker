import { useOnlineStatus } from '../hooks/useOnlineStatus';

// Shown under the header while the device has no connection.
// A "changes queued" indicator is added with the first write screens (step 2).
export default function OfflineBanner() {
  const online = useOnlineStatus();
  if (online) return null;

  return (
    <div role="status" className="bg-amber-100 px-4 py-2 text-sm font-medium text-amber-900">
      You are offline. You can keep working; changes will sync when the connection returns.
    </div>
  );
}
