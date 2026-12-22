import { useState } from 'react';
import SelectField from './SelectField';
import TextAreaField from './TextAreaField';
import TextField from './TextField';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { useOrderPayments } from '../hooks/usePayments';
import { useSettings } from '../hooks/useSettings';
import { recordPayment } from '../services/paymentService';
import { formatDate, todayISO } from '../utils/dates';
import { formatCurrency } from '../utils/format';
import { ORDER_STATUS } from '../utils/orderCalc';
import { sortPayments, validatePayment } from '../utils/payments';
import { itemLabel, selectOptions } from '../utils/settingsLists';
import { writeErrorMessage } from '../utils/writeErrors';

// Payments on an order: the list, and the Record payment form.
export default function OrderPayments({ order, user }) {
  const online = useOnlineStatus();
  const { payments, loading, error } = useOrderPayments(order.id);
  const { lists } = useSettings();
  const [values, setValues] = useState(null);
  const [errors, setErrors] = useState({});
  const [overBy, setOverBy] = useState(0);
  const [formError, setFormError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  const cancelled = order.status === ORDER_STATUS.CANCELLED;
  const balance = Number(order.balanceDue) || 0;

  function startRecording() {
    setValues({ amount: balance > 0 ? String(balance) : '', mode: order.paymentMode || '', date: todayISO(), notes: '' });
    setErrors({});
    setOverBy(0);
    setFormError('');
    setNotice('');
  }

  function close() {
    setValues(null);
    setOverBy(0);
    setErrors({});
    setFormError('');
  }

  function update(field, value) {
    setValues((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: undefined }));
    setOverBy(0);
  }

  async function submit(confirmed) {
    setFormError('');
    const result = validatePayment(values, { balanceDue: balance, paymentModes: lists.paymentModes });
    setErrors(result.errors);
    if (Object.keys(result.errors).length > 0) return;
    if (result.overBy > 0 && !confirmed) {
      setOverBy(result.overBy);
      return;
    }

    setBusy(true);
    try {
      await recordPayment(order, result.data, user);
      close();
      setNotice(`${formatCurrency(result.data.amount)} recorded.`);
    } catch (err) {
      setFormError(writeErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3">
      {notice && (
        <p role="status" className="alert alert-success">
          {notice}
        </p>
      )}

      {cancelled ? (
        <p className="alert alert-info">Cancelled orders cannot take payments.</p>
      ) : values === null ? (
        <>
          <button type="button" className="btn btn-primary w-full" onClick={startRecording} disabled={!online}>
            Record payment
          </button>
          {!online && <p className="field-hint">Recording a payment needs a connection.</p>}
        </>
      ) : (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            submit(false);
          }}
          noValidate
          className="space-y-3 rounded-lg border border-rime p-3"
        >
          <TextField
            id="pay-amount"
            label="Amount received (₹)"
            inputMode="decimal"
            autoComplete="off"
            value={values.amount}
            onChange={(e) => update('amount', e.target.value)}
            error={errors.amount}
            hint={balance > 0 ? `Balance due ${formatCurrency(balance)}` : 'Nothing is due on this order.'}
          />
          <SelectField
            id="pay-mode"
            label="Mode"
            value={values.mode}
            onChange={(value) => update('mode', value)}
            options={selectOptions(lists.paymentModes, values.mode)}
            error={errors.mode}
          />
          <TextField
            id="pay-date"
            label="Date received"
            type="date"
            value={values.date}
            onChange={(e) => update('date', e.target.value)}
            error={errors.date}
          />
          <TextAreaField
            id="pay-notes"
            label="Notes (optional)"
            rows={2}
            value={values.notes}
            onChange={(e) => update('notes', e.target.value)}
            error={errors.notes}
          />

          {overBy > 0 && (
            <div role="alert" className="alert alert-info space-y-2">
              <p>
                {formatCurrency(overBy)} more than the balance. The extra will show as credit owed to the customer.
              </p>
              <div className="flex gap-2">
                <button type="button" className="btn btn-primary flex-1" onClick={() => submit(true)} disabled={busy}>
                  Record anyway
                </button>
                <button type="button" className="btn btn-secondary flex-1" onClick={() => setOverBy(0)} disabled={busy}>
                  Change amount
                </button>
              </div>
            </div>
          )}

          {formError && (
            <p role="alert" className="alert alert-error">
              {formError}
            </p>
          )}

          <div className="flex gap-2">
            <button type="submit" className="btn btn-primary flex-1" disabled={busy || overBy > 0 || !online}>
              {busy ? 'Saving…' : 'Save payment'}
            </button>
            <button type="button" className="btn btn-secondary flex-1" onClick={close} disabled={busy}>
              Cancel
            </button>
          </div>
        </form>
      )}

      <div>
        <h4 className="mb-1 font-semibold">Payments received</h4>
        {error && <p className="alert alert-error">{error}</p>}
        {loading ? (
          <p className="text-slate-600">Loading payments…</p>
        ) : payments.length === 0 ? (
          <p className="text-slate-600">No payments yet.</p>
        ) : (
          <ul className="divide-y divide-rime">
            {sortPayments(payments).map((payment) => (
              <li key={payment.id} className="py-2">
                <p className="font-semibold">
                  {formatCurrency(payment.amount)}
                  <span className="font-normal text-slate-600"> · {itemLabel(lists.paymentModes, payment.mode)}</span>
                </p>
                <p className="text-sm text-slate-600">
                  {formatDate(payment.date)} · {payment.recordedBy?.name || 'Unknown'}
                  {payment.automatic ? ' · automatic' : ''}
                </p>
                {payment.notes && <p className="text-sm">{payment.notes}</p>}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
