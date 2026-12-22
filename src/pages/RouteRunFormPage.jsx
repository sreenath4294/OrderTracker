import { useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { setFlash } from '../components/FlashMessage';
import PayloadWarning from '../components/PayloadWarning';
import SelectField from '../components/SelectField';
import TextField from '../components/TextField';
import { useAuth } from '../hooks/useAuth';
import { useGoBack } from '../hooks/useGoBack';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { useRouteRun } from '../hooks/useRouteRun';
import { useRoutes } from '../hooks/useRoutes';
import { useStaff } from '../hooks/useStaff';
import { useVehicles } from '../hooks/useVehicles';
import { createRouteRun, updateRouteRun } from '../services/routeRunService';
import { formatWeight } from '../utils/format';
import { isValidISODate, todayISO } from '../utils/dates';
import { calcRunLoad, canEditRun, runToFormValues, validateRunForm } from '../utils/routeRuns';
import { sortByName } from '../utils/text';
import { writeErrorMessage } from '../utils/writeErrors';

// Create (/route-runs/new) or edit (/route-runs/:runId/edit) a route run. Needs a connection.
export default function RouteRunFormPage() {
  const { runId } = useParams();
  const isNew = !runId;
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const goBack = useGoBack();
  const online = useOnlineStatus();
  const { profile } = useAuth();
  const { routes, loading: routesLoading } = useRoutes();
  const { vehicles, loading: vehiclesLoading } = useVehicles();
  const { staff, loading: staffLoading } = useStaff();
  const { run, orders: runOrders, loading: runLoading } = useRouteRun(runId ?? null);

  const presetDate = searchParams.get('date');
  const [values, setValues] = useState(
    isNew ? { routeId: '', vehicleId: '', driverId: '', date: isValidISODate(presetDate ?? '') ? presetDate : todayISO() } : null,
  );
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [overload, setOverload] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isNew && run && values === null) setValues(runToFormValues(run));
  }, [isNew, run, values]);

  if (routesLoading || vehiclesLoading || staffLoading || (!isNew && runLoading)) return <p className="text-slate-600">Loading…</p>;
  if (!isNew && !run) return <p className="alert alert-error">This route run was not found.</p>;
  if (!isNew && !canEditRun(run)) return <p className="alert alert-info">Only Planned runs can be changed.</p>;
  if (values === null) return null;

  const routeOptions = sortByName(routes.filter((r) => r.active !== false || r.id === run?.routeId)).map((r) => ({
    value: r.id,
    label: r.active === false ? `${r.name} (inactive)` : r.name,
  }));
  const vehicleOptions = sortByName(vehicles.filter((v) => v.active !== false || v.id === run?.vehicleId)).map((v) => ({
    value: v.id,
    label: `${v.name} · ${formatWeight(v.payloadKg)}${v.active === false ? ' (inactive)' : ''}`,
  }));

  const driverOptions = sortByName(staff.filter((s) => s.active === true || s.id === run?.driverId)).map((s) => ({
    value: s.id,
    label: `${s.name || s.email}${s.active === true ? '' : ' (inactive)'}`,
  }));

  function update(field, value) {
    setValues((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: undefined }));
    setOverload(null);
  }

  async function save(confirmed) {
    setFormError('');
    const { errors: found, data } = validateRunForm(values, { routes, vehicles, staff, original: run });
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    // Changing to a smaller vehicle can put a run over its payload: warn first.
    if (!isNew && !confirmed) {
      const load = calcRunLoad(runOrders, data.payloadKg);
      if (load.level === 'over') {
        setOverload(load);
        return;
      }
    }

    setSaving(true);
    try {
      if (isNew) {
        const id = await createRouteRun(data, profile);
        navigate(`/route-runs/${id}`, { replace: true, state: { flash: `${data.routeName} run created.` } });
      } else {
        await updateRouteRun(run, data, profile);
        setFlash('Route run saved.');
        goBack(`/route-runs/${run.id}`);
      }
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
      <h2 className="text-2xl font-bold text-cold">{isNew ? 'New route run' : 'Edit route run'}</h2>
      {!isNew && runOrders.length > 0 && (
        <p className="alert alert-info mt-3">
          This run has orders. Changing its date does not change their delivery dates.
        </p>
      )}

      <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-5">
        <SelectField
          id="run-route"
          label="Route"
          value={values.routeId}
          onChange={(value) => update('routeId', value)}
          options={routeOptions}
          placeholder="Select a route…"
          error={errors.routeId}
        />
        <TextField
          id="run-date"
          label="Date"
          type="date"
          value={values.date}
          onChange={(e) => update('date', e.target.value)}
          error={errors.date}
        />
        <SelectField
          id="run-vehicle"
          label="Vehicle (maximum load)"
          value={values.vehicleId}
          onChange={(value) => update('vehicleId', value)}
          options={vehicleOptions}
          placeholder="Select a vehicle…"
          error={errors.vehicleId}
          hint="The same vehicle can be used on more than one run in a day."
        />

        <SelectField
          id="run-driver"
          label="Driver"
          value={values.driverId}
          onChange={(value) => update('driverId', value)}
          options={driverOptions}
          placeholder="Select a driver…"
          error={errors.driverId}
          hint="A staff member who will drive this vehicle on this run."
        />

        {!online && <p className="alert alert-info">Saving a route run needs a connection.</p>}
        {formError && (
          <p role="alert" className="alert alert-error">
            {formError}
          </p>
        )}

        {overload ? (
          <PayloadWarning
            load={overload}
            actionLabel="Save"
            busy={saving}
            onConfirm={() => save(true)}
            onCancel={() => setOverload(null)}
          />
        ) : (
          <div className="flex gap-2">
            <button type="submit" className="btn btn-primary flex-1" disabled={saving || !online}>
              {saving ? 'Saving…' : isNew ? 'Create run' : 'Save'}
            </button>
            <button
              type="button"
              className="btn btn-secondary flex-1"
              onClick={() => goBack(isNew ? '/route-runs' : `/route-runs/${run.id}`)}
              disabled={saving}
            >
              Cancel
            </button>
          </div>
        )}
      </form>
    </section>
  );
}
