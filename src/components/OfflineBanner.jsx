import { useEffect, useState } from 'react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { usePendingWrites } from '../hooks/usePendingWrites';

function changesText(count) {
  return count === 1 ? '1 change' : `${count} changes`;
}

// Shown under the header while offline, or while saved changes are still syncing.
export default function OfflineBanner() {
  const online = useOnlineStatus();
  const pending = usePendingWrites();
  const [slowSync, setSlowSync] = useState(false);

  // Only mention syncing if it takes more than a moment, so normal saves do not flash a banner.
  useEffect(() => {
    if (pending === 0) {
      setSlowSync(false);
      return undefined;
    }
    const timer = setTimeout(() => setSlowSync(true), 1500);
    return () => clearTimeout(timer);
  }, [pending]);

  if (!online) {
    return (
      <div role="status" className="bg-amber-100 px-4 py-2 text-sm font-medium text-amber-900">
        You are offline.{' '}
        {pending > 0
          ? `${changesText(pending)} saved on this phone, waiting to sync.`
          : 'You can keep working; changes will sync when the connection returns.'}
      </div>
    );
  }

  if (pending > 0 && slowSync) {
    return (
      <div role="status" className="bg-cold-light px-4 py-2 text-sm font-medium text-white">
        Syncing {changesText(pending)}…
      </div>
    );
  }

  return null;
}
