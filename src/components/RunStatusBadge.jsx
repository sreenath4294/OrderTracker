import { RUN_STATUS } from '../utils/routeRuns';

const STYLES = {
  [RUN_STATUS.PLANNED]: 'bg-sky-100 text-sky-900',
  [RUN_STATUS.DISPATCHED]: 'bg-amber-100 text-amber-900',
  [RUN_STATUS.COMPLETED]: 'bg-emerald-100 text-emerald-900',
};

export default function RunStatusBadge({ status }) {
  return (
    <span className={`inline-block whitespace-nowrap rounded px-2 py-0.5 text-xs font-semibold ${STYLES[status] ?? 'bg-slate-100'}`}>
      {status}
    </span>
  );
}
