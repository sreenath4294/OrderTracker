import { formatWeight } from '../utils/format';

// Shown before an action that would put a run over its payload. The user can still go ahead.
export default function PayloadWarning({ load, actionLabel, onConfirm, onCancel, busy }) {
  return (
    <div role="alert" className="rounded-lg border border-red-300 bg-red-50 p-3 text-red-900">
      <p className="font-semibold">Over payload</p>
      <p className="text-sm">
        Load becomes {formatWeight(load.totalWeight)} of {formatWeight(load.payloadKg)} ({load.percent}%).
        {` ${actionLabel} anyway?`}
      </p>
      <div className="mt-2 flex gap-2">
        <button type="button" className="btn flex-1 bg-red-700 text-white hover:bg-red-800" onClick={onConfirm} disabled={busy}>
          {actionLabel} anyway
        </button>
        <button type="button" className="btn btn-secondary flex-1" onClick={onCancel} disabled={busy}>
          Cancel
        </button>
      </div>
    </div>
  );
}
