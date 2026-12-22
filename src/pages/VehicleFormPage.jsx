import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import TextField from '../components/TextField';
import { useVehicles } from '../hooks/useVehicles';
import { createVehicle, setVehicleActive, updateVehicle } from '../services/vehicleService';
import { settleWrite } from '../services/writeTracker';
import { EMPTY_VEHICLE_FORM, hasErrors, validateVehicle, vehicleToFormValues } from '../utils/validation';
import { QUEUED_MESSAGE, writeErrorMessage } from '../utils/writeErrors';

// Add (/vehicles/new) or edit (/vehicles/:vehicleId) a vehicle. Admin only.
export default function VehicleFormPage() {
  const { vehicleId } = useParams();
  const isNew = !vehicleId;
  const navigate = useNavigate();
  const { vehicles, loading } = useVehicles();
  const vehicle = isNew ? null : vehicles.find((v) => v.id === vehicleId);

  const [values, setValues] = useState(isNew ? { ...EMPTY_VEHICLE_FORM } : null);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isNew && vehicle && values === null) setValues(vehicleToFormValues(vehicle));
  }, [isNew, vehicle, values]);

  if (!isNew && loading) return <p className="text-slate-600">Loading vehicle…</p>;
  if (!isNew && !vehicle) return <p className="alert alert-error">This vehicle was not found.</p>;
  if (values === null) return null;

  const active = isNew || vehicle.active !== false;

  function update(field, value) {
    setValues((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: undefined }));
  }

  function finish(outcome, savedMessage) {
    navigate('/vehicles', { replace: true, state: { flash: outcome === 'saved' ? savedMessage : QUEUED_MESSAGE } });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError('');
    const { errors: found, data } = validateVehicle(values, vehicles, vehicleId);
    setErrors(found);
    if (hasErrors(found)) return;

    setSaving(true);
    try {
      const outcome = await settleWrite(isNew ? createVehicle(data) : updateVehicle(vehicleId, data));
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
      const outcome = await settleWrite(setVehicleActive(vehicleId, !active));
      finish(outcome, active ? `${vehicle.name} deactivated.` : `${vehicle.name} reactivated.`);
    } catch (err) {
      setFormError(writeErrorMessage(err));
      setSaving(false);
    }
  }

  return (
    <section>
      <h2 className="text-2xl font-bold text-cold">{isNew ? 'Add vehicle' : 'Edit vehicle'}</h2>
      {!active && <p className="alert alert-info mt-3">This vehicle is inactive and cannot be used for new route runs.</p>}

      <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-5">
        <TextField
          id="vehicle-name"
          label="Name"
          placeholder="Van 1"
          value={values.name}
          onChange={(e) => update('name', e.target.value)}
          error={errors.name}
          autoComplete="off"
        />
        <TextField
          id="vehicle-number"
          label="Registration number (optional)"
          placeholder="TS09 AB 1234"
          autoCapitalize="characters"
          value={values.number}
          onChange={(e) => update('number', e.target.value)}
          error={errors.number}
          autoComplete="off"
        />
        <TextField
          id="vehicle-payload"
          label="Maximum load (kg)"
          inputMode="decimal"
          value={values.payloadKg}
          onChange={(e) => update('payloadKg', e.target.value)}
          error={errors.payloadKg}
          hint="Route runs warn when their orders would weigh more than this."
          autoComplete="off"
        />

        {formError && (
          <p role="alert" className="alert alert-error">
            {formError}
          </p>
        )}

        <div className="flex gap-2">
          <button type="submit" className="btn btn-primary flex-1" disabled={saving || loading}>
            {saving ? 'Saving…' : 'Save'}
          </button>
          <button type="button" className="btn btn-secondary flex-1" onClick={() => navigate('/vehicles')} disabled={saving}>
            Cancel
          </button>
        </div>
      </form>

      {!isNew && (
        <div className="mt-8 border-t border-rime pt-5">
          <button type="button" className="btn btn-secondary w-full" onClick={handleToggleActive} disabled={saving}>
            {active ? 'Deactivate vehicle' : 'Reactivate vehicle'}
          </button>
          <p className="field-hint">
            {active
              ? 'Inactive vehicles stay on past route runs but cannot be chosen for new ones.'
              : 'Reactivated vehicles can be chosen for new route runs again.'}
          </p>
        </div>
      )}
    </section>
  );
}
