import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import TextAreaField from '../components/TextAreaField';
import TextField from '../components/TextField';
import { useRoutes } from '../hooks/useRoutes';
import { createRoute, setRouteActive, updateRoute } from '../services/routeService';
import { settleWrite } from '../services/writeTracker';
import { EMPTY_ROUTE_FORM, hasErrors, routeToFormValues, validateRoute } from '../utils/validation';
import { QUEUED_MESSAGE, writeErrorMessage } from '../utils/writeErrors';

// Add (/routes/new) or edit (/routes/:routeId) a route master.
export default function RouteFormPage() {
  const { routeId } = useParams();
  const isNew = !routeId;
  const navigate = useNavigate();
  const { routes, loading } = useRoutes();
  const route = isNew ? null : routes.find((r) => r.id === routeId);

  const [values, setValues] = useState(isNew ? { ...EMPTY_ROUTE_FORM } : null);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isNew && route && values === null) setValues(routeToFormValues(route));
  }, [isNew, route, values]);

  if (!isNew && loading) return <p className="text-slate-600">Loading route…</p>;
  if (!isNew && !route) return <p className="alert alert-error">This route was not found.</p>;
  if (values === null) return null;

  const active = isNew || route.active !== false;

  function update(field, value) {
    setValues((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: undefined }));
  }

  function finish(outcome, savedMessage) {
    navigate('/routes', { replace: true, state: { flash: outcome === 'saved' ? savedMessage : QUEUED_MESSAGE } });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError('');
    const { errors: found, data } = validateRoute(values, routes, routeId);
    setErrors(found);
    if (hasErrors(found)) return;

    setSaving(true);
    try {
      const outcome = await settleWrite(isNew ? createRoute(data) : updateRoute(routeId, data));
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
      const outcome = await settleWrite(setRouteActive(routeId, !active));
      finish(outcome, active ? `${route.name} deactivated.` : `${route.name} reactivated.`);
    } catch (err) {
      setFormError(writeErrorMessage(err));
      setSaving(false);
    }
  }

  return (
    <section>
      <h2 className="text-2xl font-bold text-cold">{isNew ? 'Add route' : 'Edit route'}</h2>
      {!active && <p className="alert alert-info mt-3">This route is inactive and cannot be used for new route runs.</p>}

      <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-5">
        <TextField
          id="route-name"
          label="Name"
          placeholder="Ameerpet route"
          value={values.name}
          onChange={(e) => update('name', e.target.value)}
          error={errors.name}
          autoComplete="off"
        />
        <TextAreaField
          id="route-notes"
          label="Notes (optional)"
          value={values.notes}
          onChange={(e) => update('notes', e.target.value)}
          error={errors.notes}
          hint="For example, areas covered or delivery timings."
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
          <button type="button" className="btn btn-secondary flex-1" onClick={() => navigate('/routes')} disabled={saving}>
            Cancel
          </button>
        </div>
      </form>

      {!isNew && (
        <div className="mt-8 border-t border-rime pt-5">
          <button type="button" className="btn btn-secondary w-full" onClick={handleToggleActive} disabled={saving}>
            {active ? 'Deactivate route' : 'Reactivate route'}
          </button>
          <p className="field-hint">
            {active
              ? 'Inactive routes stay on past route runs but cannot be used for new ones.'
              : 'Reactivated routes can be used for new route runs again.'}
          </p>
        </div>
      )}
    </section>
  );
}
