import { useActivityLog } from '../hooks/useActivityLog';
import { useSettings } from '../hooks/useSettings';
import { describeActivity } from '../utils/activityLog';
import { formatDateTime } from '../utils/dates';

// The order's activity log, newest first.
export default function ActivityTimeline({ orderId }) {
  const { entries, loading, error } = useActivityLog(orderId);
  const { lists } = useSettings();

  if (loading) return <p className="text-slate-600">Loading activity…</p>;
  if (error) return <p className="alert alert-error">{error}</p>;
  if (entries.length === 0) return <p className="text-slate-600">No activity recorded.</p>;

  return (
    <ol className="relative space-y-4 border-l-2 border-rime pl-5">
      {entries.map((entry) => {
        const { title, lines } = describeActivity(entry, { paymentModes: lists.paymentModes });
        return (
          <li key={entry.id} className="relative">
            <span className="absolute -left-[27px] top-1.5 h-3 w-3 rounded-full border-2 border-white bg-glacier" aria-hidden="true" />
            <p className="font-semibold">{title}</p>
            <p className="text-sm text-slate-600">{formatDateTime(entry.timestamp)}</p>
            {lines.length > 0 && (
              <ul className="mt-1 space-y-0.5 text-sm">
                {lines.map((line, index) => (
                  <li key={index} className="break-words">
                    {line}
                  </li>
                ))}
              </ul>
            )}
          </li>
        );
      })}
    </ol>
  );
}
