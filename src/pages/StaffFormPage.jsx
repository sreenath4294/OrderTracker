import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import SegmentedControl from '../components/SegmentedControl';
import TextField from '../components/TextField';
import { useAuth } from '../hooks/useAuth';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { useStaff } from '../hooks/useStaff';
import { authErrorMessage } from '../utils/authErrors';
import { createStaffLogin, createStaffProfile, setStaffActive, updateStaffDetails, updateStaffProfile } from '../services/staffService';
import { settleWrite } from '../services/writeTracker';
import {
  canChangeAccess,
  EMPTY_STAFF_FORM,
  hasErrors,
  MIN_TEMP_PASSWORD,
  staffToFormValues,
  validateNewStaff,
  validateStaff,
} from '../utils/validation';
import { QUEUED_MESSAGE, writeErrorMessage } from '../utils/writeErrors';

const ROLE_OPTIONS = [
  { value: 'office', label: 'Office' },
  { value: 'admin', label: 'Admin' },
];

// Add (/staff/new) or edit (/staff/:staffId) a staff member. Admin only.
export default function StaffFormPage() {
  const { staffId } = useParams();
  const isNew = !staffId;
  const navigate = useNavigate();
  const online = useOnlineStatus();
  const { profile } = useAuth();
  const { staff, loading } = useStaff();
  const member = isNew ? null : staff.find((s) => s.id === staffId);
  const isSelf = !isNew && !canChangeAccess(profile.id, staffId);

  const [values, setValues] = useState(isNew ? { ...EMPTY_STAFF_FORM, password: '' } : null);
  // The login UID once it exists. If saving the profile fails, the next save reuses this login.
  const [createdUid, setCreatedUid] = useState('');
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isNew && member && values === null) setValues(staffToFormValues(member));
  }, [isNew, member, values]);

  if (!isNew && loading) return <p className="text-slate-600">Loading staff member…</p>;
  if (!isNew && !member) return <p className="alert alert-error">This staff member was not found.</p>;
  if (values === null) return null;

  const active = isNew || member.active === true;

  function update(field, value) {
    setValues((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: undefined }));
  }

  function finish(outcome, savedMessage) {
    navigate('/staff', { replace: true, state: { flash: outcome === 'saved' ? savedMessage : QUEUED_MESSAGE } });
  }

  async function handleCreate() {
    const result = validateNewStaff(values, staff);
    setErrors(result.errors);
    if (hasErrors(result.errors)) return;

    setSaving(true);
    let uid = createdUid;
    try {
      if (!uid) {
        uid = await createStaffLogin(result.data.email, result.password);
        setCreatedUid(uid);
      }
      await createStaffProfile({ uid, ...result.data });
      finish('saved', `${result.data.name} added. Share the temporary password with them.`);
    } catch (err) {
      const message = err?.code?.startsWith?.('auth/') ? authErrorMessage(err) : writeErrorMessage(err);
      setFormError(
        uid && !createdUid
          ? `${message} The login was created, so press Save again to finish.`
          : message,
      );
      setSaving(false);
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError('');
    if (isNew) {
      if (!online) return setFormError('Adding a staff member needs a connection.');
      return handleCreate();
    }

    const { errors: found, data } = validateStaff(values, { isNew: false });
    setErrors(found);
    if (hasErrors(found)) return;

    setSaving(true);
    try {
      const write = isSelf ? updateStaffDetails(staffId, data) : updateStaffProfile(staffId, data);
      finish(await settleWrite(write), `${data.name} saved.`);
    } catch (err) {
      setFormError(writeErrorMessage(err));
      setSaving(false);
    }
  }

  async function handleToggleActive() {
    setFormError('');
    setSaving(true);
    try {
      const outcome = await settleWrite(setStaffActive(staffId, !active));
      finish(
        outcome,
        active ? `${member.name} deactivated. They are signed out and cannot sign in.` : `${member.name} reactivated.`,
      );
    } catch (err) {
      setFormError(writeErrorMessage(err));
      setSaving(false);
    }
  }

  return (
    <section>
      <h2 className="text-2xl font-bold text-cold">{isNew ? 'Add staff member' : 'Edit staff member'}</h2>
      {!active && <p className="alert alert-info mt-3">This staff member is deactivated and cannot sign in.</p>}

      <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-5">
        {!isNew && (
          <div>
            <p className="field-label">Login ID</p>
            <p className="break-all rounded-lg border border-rime bg-frost px-3 py-2 text-sm">{staffId}</p>
          </div>
        )}

        <TextField
          id="staff-name"
          label="Name"
          value={values.name}
          onChange={(e) => update('name', e.target.value)}
          error={errors.name}
          autoComplete="off"
        />
        <TextField
          id="staff-email"
          label="Email"
          type="email"
          inputMode="email"
          autoCapitalize="none"
          spellCheck="false"
          value={values.email}
          onChange={(e) => update('email', e.target.value)}
          error={errors.email}
          hint="They sign in with this email."
          autoComplete="off"
        />
        <TextField
          id="staff-phone"
          label="Phone (optional)"
          type="tel"
          inputMode="tel"
          value={values.phone}
          onChange={(e) => update('phone', e.target.value)}
          error={errors.phone}
          autoComplete="off"
        />

        {isNew && (
          <TextField
            id="staff-password"
            label="Temporary password"
            type="text"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck="false"
            value={values.password}
            onChange={(e) => update('password', e.target.value)}
            error={errors.password}
            hint={`At least ${MIN_TEMP_PASSWORD} characters. Tell them this password. They can change it with Forgot password.`}
          />
        )}

        {isSelf ? (
          <div>
            <p className="field-label">Role</p>
            <p className="alert alert-info">You cannot change your own role. Ask another admin.</p>
          </div>
        ) : (
          <SegmentedControl
            id="staff-role"
            label="Role"
            options={ROLE_OPTIONS}
            value={values.role}
            onChange={(value) => update('role', value)}
            error={errors.role}
          />
        )}

        {isNew && !online && <p className="alert alert-info">Adding a staff member needs a connection. Connect and try again.</p>}

        {formError && (
          <p role="alert" className="alert alert-error">
            {formError}
          </p>
        )}

        <div className="flex gap-2">
          <button type="submit" className="btn btn-primary flex-1" disabled={saving || loading || (isNew && !online)}>
            {saving ? 'Saving…' : isNew ? 'Create staff login' : 'Save'}
          </button>
          <button type="button" className="btn btn-secondary flex-1" onClick={() => navigate('/staff')} disabled={saving}>
            Cancel
          </button>
        </div>
      </form>

      {!isNew && !isSelf && (
        <div className="mt-8 border-t border-rime pt-5">
          <button type="button" className="btn btn-secondary w-full" onClick={handleToggleActive} disabled={saving}>
            {active ? 'Deactivate staff member' : 'Reactivate staff member'}
          </button>
          <p className="field-hint">
            {active
              ? 'They are signed out straight away and cannot sign in until reactivated. Their past work stays.'
              : 'They can sign in again with their existing login.'}
          </p>
        </div>
      )}
      {isSelf && <p className="field-hint mt-6">You cannot deactivate your own account.</p>}
    </section>
  );
}
