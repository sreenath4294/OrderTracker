import { formatWeight } from '../utils/format';

const BAR_COLOURS = {
  ok: 'bg-emerald-600',
  warning: 'bg-amber-500',
  over: 'bg-red-600',
};

const TEXT_COLOURS = {
  ok: 'text-ink',
  warning: 'text-amber-800',
  over: 'text-red-700',
};

/**
 * Load against payload. load: { totalWeight, payloadKg, percent, level } from calcRunLoad.
 * Amber at 90%, red above 100%.
 */
export default function LoadBar({ load, compact = false }) {
  const width = Math.min(load.percent, 100);
  return (
    <div>
      <div
        className={`w-full overflow-hidden rounded-full bg-slate-200 ${compact ? 'h-2' : 'h-3'}`}
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(width)}
        aria-label="Load"
      >
        <div className={`h-full ${BAR_COLOURS[load.level]}`} style={{ width: `${width}%` }} />
      </div>
      <p className={`mt-1 text-sm ${TEXT_COLOURS[load.level]} ${load.level === 'ok' ? '' : 'font-semibold'}`}>
        {formatWeight(load.totalWeight)} of {formatWeight(load.payloadKg)} · {load.percent}%
        {load.level === 'over' && ' · over payload'}
      </p>
    </div>
  );
}
