import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import CustomerPicker from '../components/CustomerPicker';
import { setFlash } from '../components/FlashMessage';
import OrderLineEditor from '../components/OrderLineEditor';
import PayloadWarning from '../components/PayloadWarning';
import SelectField from '../components/SelectField';
import TextAreaField from '../components/TextAreaField';
import TextField from '../components/TextField';
import { useAuth } from '../hooks/useAuth';
import { useCustomers } from '../hooks/useCustomers';
import { useGoBack } from '../hooks/useGoBack';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { useOrder } from '../hooks/useOrder';
import { useProducts } from '../hooks/useProducts';
import { useRouteRun } from '../hooks/useRouteRun';
import { listsReady, useSettings } from '../hooks/useSettings';
import { createOrder, updateOrder } from '../services/orderService';
import { settleWrite } from '../services/writeTracker';
import { todayISO } from '../utils/dates';
import { formatCurrency, formatWeight } from '../utils/format';
import { canEditOrder } from '../utils/orderCalc';
import {
  diffOrder,
  emptyLine,
  emptyOrderForm,
  orderFormHasErrors,
  orderToFormValues,
  previewTotals,
  validateOrderForm,
} from '../utils/orderForm';
import { checkPayload } from '../utils/routeRuns';
import { selectOptions } from '../utils/settingsLists';
import { QUEUED_MESSAGE, writeErrorMessage } from '../utils/writeErrors';

// Create (/orders/new) or edit (/orders/:orderId/edit) an order.
export default function OrderFormPage() {
  const { orderId } = useParams();
  const isNew = !orderId;
  const navigate = useNavigate();
  const goBack = useGoBack();
  const online = useOnlineStatus();
  const { profile } = useAuth();
  const { order, loading: orderLoading } = useOrder(orderId);
  const { customers, loading: customersLoading } = useCustomers();
  const { products, loading: productsLoading } = useProducts();
  const { lists, loading: listsLoading } = useSettings();
  const { run, orders: runOrders } = useRouteRun(order?.routeRunId ?? null);
  const [overload, setOverload] = useState(null);

  const [values, setValues] = useState(isNew ? emptyOrderForm(todayISO()) : null);
  const [errors, setErrors] = useState({});
  const [lineErrors, setLineErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [notice, setNotice] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isNew && order && values === null) setValues(orderToFormValues(order));
  }, [isNew, order, values]);

  const totals = useMemo(() => (values ? previewTotals(values.lines) : { totalWeight: 0, totalAmount: 0 }), [values]);
  const keepProductIds = useMemo(() => new Set((order?.items ?? []).map((item) => item.productId)), [order]);

  if ((!isNew && orderLoading) || customersLoading || productsLoading || listsLoading) {
    return <p className="text-slate-600">Loading…</p>;
  }
  if (!isNew && !order) return <p className="alert alert-error">This order was not found.</p>;
  if (!isNew && !canEditOrder(order)) {
    return <p className="alert alert-info">{order.orderNumber} is cancelled and cannot be edited.</p>;
  }
  if (!listsReady(lists)) {
    return <p className="alert alert-info">Settings lists are not set up yet. An admin needs to open the app once while online.</p>;
  }
  if (values === null) return null;

  const creatingOffline = isNew && !online;

  function clearMessages() {
    setFormError('');
    setNotice('');
  }

  function selectCustomer(customer) {
    // Choosing a customer pre-fills the payment mode from their default.
    setValues((prev) => ({ ...prev, customerId: customer.id, paymentMode: customer.paymentType ?? '' }));
    setErrors((prev) => ({ ...prev, customerId: undefined, paymentMode: undefined }));
    clearMessages();
  }

  function setField(field, value) {
    setValues((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: undefined }));
  }

  function updateLine(key, line) {
    setValues((prev) => ({ ...prev, lines: prev.lines.map((l) => (l.key === key ? line : l)) }));
    setLineErrors((prev) => ({ ...prev, [key]: undefined }));
  }

  function addLine() {
    setValues((prev) => ({ ...prev, lines: [...prev.lines, emptyLine()] }));
    setErrors((prev) => ({ ...prev, lines: undefined }));
  }

  function removeLine(key) {
    setValues((prev) => ({ ...prev, lines: prev.lines.filter((l) => l.key !== key) }));
  }

  async function save(andNew, payloadConfirmed = false) {
    clearMessages();
    setOverload(null);
    const result = validateOrderForm(values, {
      customers,
      products,
      paymentModes: lists.paymentModes,
      original: order,
    });
    setErrors(result.errors);
    const cleanLineErrors = Object.fromEntries(Object.entries(result.lineErrors).filter(([, v]) => v));
    setLineErrors(cleanLineErrors);
    if (orderFormHasErrors(result)) {
      setFormError('Please fix the highlighted fields.');
      return;
    }

    setSaving(true);
    try {
      if (isNew) {
        const { id, orderNumber } = await createOrder(result.data, profile);
        if (andNew) {
          setValues(emptyOrderForm(values.deliveryDate));
          setErrors({});
          setLineErrors({});
          setNotice(`${orderNumber} created for ${result.data.customerName}. Enter the next order.`);
          setSaving(false);
          window.scrollTo({ top: 0, behavior: 'smooth' });
          return;
        }
        navigate(`/orders/${id}`, { replace: true, state: { flash: `${orderNumber} created.` } });
        return;
      }

      const changes = diffOrder(order, result.data);

      // Same payload check as adding to a run: warn if the edit puts the run over its payload.
      if (run && !payloadConfirmed) {
        const check = checkPayload(runOrders, run.payloadKg, { ...order, totalWeight: result.data.totalWeight });
        const before = checkPayload(runOrders, run.payloadKg, order);
        if (check.exceeds && check.totalWeight > before.totalWeight) {
          setOverload(check);
          setSaving(false);
          return;
        }
      }

      if (!changes.newValue) {
        setFlash('No changes to save.');
        goBack(`/orders/${order.id}`);
        return;
      }
      const outcome = await settleWrite(updateOrder(order, result.data, changes, profile));
      setFlash(outcome === 'saved' ? `${order.orderNumber} saved.` : QUEUED_MESSAGE);
      goBack(`/orders/${order.id}`);
    } catch (err) {
      setFormError(writeErrorMessage(err));
      setSaving(false);
    }
  }

  function handleSubmit(event) {
    event.preventDefault();
    save(false);
  }

  return (
    <section>
      <h2 className="text-2xl font-bold text-cold">{isNew ? 'New order' : `Edit ${order.orderNumber}`}</h2>
      {!isNew && <p className="mt-1 text-slate-600">Status: {order.status}</p>}
      {!isNew && order.routeRunId && (
        <p className="alert alert-info mt-3">This order is on a route run. Changing its lines changes the run’s load.</p>
      )}
      {notice && (
        <p role="status" className="alert alert-success mt-3">
          {notice}
        </p>
      )}

      <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-5">
        <CustomerPicker
          customers={customers}
          value={values.customerId}
          onSelect={selectCustomer}
          keepId={order?.customerId}
          error={errors.customerId}
        />

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <TextField
            id="delivery-date"
            label="Delivery date"
            type="date"
            value={values.deliveryDate}
            onChange={(e) => setField('deliveryDate', e.target.value)}
            error={errors.deliveryDate}
          />
          <SelectField
            id="payment-mode"
            label="Payment mode"
            value={values.paymentMode}
            onChange={(value) => setField('paymentMode', value)}
            options={selectOptions(lists.paymentModes, order?.paymentMode)}
            error={errors.paymentMode}
          />
        </div>

        <div className="space-y-3">
          <h3 className="text-lg font-bold text-cold">Products</h3>
          {values.lines.map((line, index) => (
            <OrderLineEditor
              key={line.key}
              line={line}
              index={index}
              products={products}
              keepProductIds={keepProductIds}
              errors={lineErrors[line.key]}
              onChange={(updated) => updateLine(line.key, updated)}
              onRemove={() => removeLine(line.key)}
              canRemove={values.lines.length > 1}
            />
          ))}
          {errors.lines && <p className="field-error">{errors.lines}</p>}
          <button type="button" className="btn btn-secondary w-full" onClick={addLine}>
            + Add product
          </button>
        </div>

        <TextAreaField
          id="order-notes"
          label="Notes (optional)"
          value={values.notes}
          onChange={(e) => setField('notes', e.target.value)}
          error={errors.notes}
        />

        {creatingOffline && (
          <p className="alert alert-info">Creating an order needs a connection, to give it the next order number.</p>
        )}
        {formError && (
          <p role="alert" className="alert alert-error">
            {formError}
          </p>
        )}
        {overload && (
          <PayloadWarning
            load={overload}
            actionLabel="Save"
            busy={saving}
            onConfirm={() => save(false, true)}
            onCancel={() => setOverload(null)}
          />
        )}

        {/* Live totals and actions stay visible at the bottom of the screen. */}
        <div
          className="sticky bottom-0 -mx-4 border-t border-rime bg-white px-4 pt-3"
          style={{ paddingBottom: 'calc(0.75rem + env(safe-area-inset-bottom))' }}
        >
          <div className="mb-3 flex items-baseline justify-between">
            <span className="text-slate-600">
              Total weight <strong className="text-ink">{formatWeight(totals.totalWeight)}</strong>
            </span>
            <span className="text-xl font-bold text-cold">{formatCurrency(totals.totalAmount)}</span>
          </div>
          <div className="flex gap-2">
            <button type="submit" className="btn btn-primary flex-1" disabled={saving || creatingOffline}>
              {saving ? 'Saving…' : 'Save'}
            </button>
            {isNew ? (
              <button
                type="button"
                className="btn btn-secondary flex-1"
                onClick={() => save(true)}
                disabled={saving || creatingOffline}
              >
                Save &amp; New
              </button>
            ) : (
              <button type="button" className="btn btn-secondary flex-1" onClick={() => goBack(`/orders/${order.id}`)} disabled={saving}>
                Cancel
              </button>
            )}
          </div>
        </div>
      </form>
    </section>
  );
}
