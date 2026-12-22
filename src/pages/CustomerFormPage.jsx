import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import SelectField from '../components/SelectField';
import TextField from '../components/TextField';
import { useCustomers } from '../hooks/useCustomers';
import { listsReady, useSettings } from '../hooks/useSettings';
import { createCustomer, setCustomerActive, updateCustomer } from '../services/customerService';
import { settleWrite } from '../services/writeTracker';
import { selectOptions } from '../utils/settingsLists';
import {
  customerToFormValues,
  EMPTY_CUSTOMER_FORM,
  hasErrors,
  validateCustomer,
} from '../utils/validation';
import { QUEUED_MESSAGE, writeErrorMessage } from '../utils/writeErrors';

// Add (/customers/new) or edit (/customers/:customerId) a customer.
export default function CustomerFormPage() {
  const { customerId } = useParams();
  const isNew = !customerId;
  const navigate = useNavigate();
  const { customers, loading } = useCustomers();
  const { lists, loading: listsLoading } = useSettings();
  const customer = isNew ? null : customers.find((c) => c.id === customerId);

  const [values, setValues] = useState(isNew ? { ...EMPTY_CUSTOMER_FORM } : null);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isNew && customer && values === null) setValues(customerToFormValues(customer));
  }, [isNew, customer, values]);

  if ((!isNew && loading) || listsLoading) return <p className="text-slate-600">Loading customer…</p>;
  if (!isNew && !customer) return <p className="alert alert-error">This customer was not found.</p>;
  if (values === null) return null;

  if (!listsReady(lists)) {
    return (
      <p className="alert alert-info">
        The customer type, billing type and payment mode lists are not set up yet. An admin needs to open the app
        once while online.
      </p>
    );
  }

  const active = isNew || customer.active !== false;

  function update(field, value) {
    setValues((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: undefined }));
  }

  function finish(outcome, savedMessage) {
    navigate('/customers', {
      replace: true,
      state: { flash: outcome === 'saved' ? savedMessage : QUEUED_MESSAGE },
    });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError('');
    const { errors: found, data } = validateCustomer(values, lists);
    setErrors(found);
    if (hasErrors(found)) return;

    setSaving(true);
    try {
      const outcome = await settleWrite(isNew ? createCustomer(data) : updateCustomer(customerId, data));
      finish(outcome, isNew ? `${data.name} added.` : `${data.name} saved.`);
    } catch (err) {
      setFormError(writeErrorMessage(err));
      setSaving(false);
    }
  }

  async function handleToggleActive() {
    setFormError('');
    setSaving(true);
    try {
      const outcome = await settleWrite(setCustomerActive(customerId, !active));
      finish(outcome, active ? `${customer.name} deactivated.` : `${customer.name} reactivated.`);
    } catch (err) {
      setFormError(writeErrorMessage(err));
      setSaving(false);
    }
  }

  return (
    <section>
      <h2 className="text-2xl font-bold text-cold">{isNew ? 'Add customer' : 'Edit customer'}</h2>
      {!active && (
        <p className="alert alert-info mt-3">This customer is inactive and cannot be chosen for new orders.</p>
      )}

      <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-5">
        <TextField
          id="customer-name"
          label="Name"
          value={values.name}
          onChange={(e) => update('name', e.target.value)}
          error={errors.name}
          autoComplete="off"
        />

        <TextField
          id="customer-location"
          label="Location"
          value={values.location}
          onChange={(e) => update('location', e.target.value)}
          error={errors.location}
          autoComplete="off"
        />

        <SelectField
          id="customer-type"
          label="Customer type"
          value={values.customerType}
          onChange={(value) => update('customerType', value)}
          options={selectOptions(lists.customerTypes, customer?.customerType)}
          error={errors.customerType}
        />

        <SelectField
          id="billing-type"
          label="Billing type"
          value={values.billingType}
          onChange={(value) => update('billingType', value)}
          options={selectOptions(lists.billingTypes, customer?.billingType)}
          error={errors.billingType}
        />

        <SelectField
          id="payment-type"
          label="Default payment mode"
          value={values.paymentType}
          onChange={(value) => update('paymentType', value)}
          options={selectOptions(lists.paymentModes, customer?.paymentType)}
          error={errors.paymentType}
          hint="Pre-filled on this customer's new orders."
        />

        <TextField
          id="customer-phone"
          label="Phone (optional)"
          type="tel"
          inputMode="tel"
          autoComplete="off"
          value={values.phone}
          onChange={(e) => update('phone', e.target.value)}
          error={errors.phone}
        />

        {formError && (
          <p role="alert" className="alert alert-error">
            {formError}
          </p>
        )}

        <div className="flex gap-2">
          <button type="submit" className="btn btn-primary flex-1" disabled={saving}>
            {saving ? 'Saving…' : 'Save'}
          </button>
          <button
            type="button"
            className="btn btn-secondary flex-1"
            onClick={() => navigate('/customers')}
            disabled={saving}
          >
            Cancel
          </button>
        </div>
      </form>

      {!isNew && (
        <Link to={`/customers/${customerId}/account`} className="btn btn-secondary mt-6 w-full">
          View account and payments
        </Link>
      )}

      {!isNew && (
        <div className="mt-8 border-t border-rime pt-5">
          <button type="button" className="btn btn-secondary w-full" onClick={handleToggleActive} disabled={saving}>
            {active ? 'Deactivate customer' : 'Reactivate customer'}
          </button>
          <p className="field-hint">
            {active
              ? 'Inactive customers keep their orders and history but cannot be chosen for new orders.'
              : 'Reactivated customers can be chosen for new orders again.'}
          </p>
        </div>
      )}
    </section>
  );
}
