import { ORDER_STATUS, PAYMENT_STATUS } from '../utils/orderCalc';

const STATUS_STYLES = {
  [ORDER_STATUS.NEW]: 'bg-sky-100 text-sky-900',
  [ORDER_STATUS.ASSIGNED]: 'bg-indigo-100 text-indigo-900',
  [ORDER_STATUS.OUT_FOR_DELIVERY]: 'bg-amber-100 text-amber-900',
  [ORDER_STATUS.DELIVERED]: 'bg-emerald-100 text-emerald-900',
  [ORDER_STATUS.CANCELLED]: 'bg-slate-200 text-slate-700 line-through',
};

const PAYMENT_STYLES = {
  [PAYMENT_STATUS.UNPAID]: 'bg-red-100 text-red-900',
  [PAYMENT_STATUS.PARTLY_PAID]: 'bg-amber-100 text-amber-900',
  [PAYMENT_STATUS.PAID]: 'bg-emerald-100 text-emerald-900',
};

const BASE = 'inline-block whitespace-nowrap rounded px-2 py-0.5 text-xs font-semibold';

export function OrderStatusBadge({ status }) {
  return <span className={`${BASE} ${STATUS_STYLES[status] ?? 'bg-slate-100 text-slate-700'}`}>{status}</span>;
}

export function PaymentStatusBadge({ status }) {
  return <span className={`${BASE} ${PAYMENT_STYLES[status] ?? 'bg-slate-100 text-slate-700'}`}>{status}</span>;
}
