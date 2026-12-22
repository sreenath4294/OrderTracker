import { useState } from 'react';
import { updateSettingsList } from '../services/settingsService';
import { addItem, renameItem, setItemActive } from '../utils/settingsLists';
import { writeErrorMessage } from '../utils/writeErrors';
import StatusBadge from './StatusBadge';

/**
 * Edits one settings list: add, rename, activate/deactivate.
 * Changes run in a transaction, so they need a connection.
 */
export default function SettingsListEditor({ config, items, online }) {
  const [newLabel, setNewLabel] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editLabel, setEditLabel] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const disabled = busy || !online;

  async function run(change, successMessage) {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await updateSettingsList(config.key, change);
      setNotice(successMessage);
      return true;
    } catch (err) {
      setError(writeErrorMessage(err));
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function handleAdd(event) {
    event.preventDefault();
    const label = newLabel;
    const ok = await run((list) => addItem(list, label, config.idPrefix), `Added "${label.trim()}".`);
    if (ok) setNewLabel('');
  }

  function startRename(item) {
    setEditingId(item.id);
    setEditLabel(item.label);
    setError('');
    setNotice('');
  }

  async function handleRename(event) {
    event.preventDefault();
    const id = editingId;
    const label = editLabel;
    const ok = await run((list) => renameItem(list, id, label), 'Renamed. Existing records now show the new name.');
    if (ok) setEditingId(null);
  }

  function handleToggle(item) {
    run(
      (list) => setItemActive(list, item.id, !item.active),
      item.active
        ? `"${item.label}" deactivated. It no longer appears in dropdowns.`
        : `"${item.label}" reactivated.`,
    );
  }

  const inputId = `add-${config.key}`;

  return (
    <section className="rounded-lg border border-rime bg-white">
      <h3 className="border-b border-rime px-4 py-3 text-lg font-bold text-cold">{config.title}</h3>

      <ul className="divide-y divide-rime">
        {items.map((item) =>
          editingId === item.id ? (
            <li key={item.id} className="px-4 py-3">
              <form onSubmit={handleRename} className="space-y-2">
                <label htmlFor={`rename-${item.id}`} className="field-label">
                  Rename “{item.label}”
                </label>
                <input
                  id={`rename-${item.id}`}
                  className="field-input"
                  value={editLabel}
                  onChange={(e) => setEditLabel(e.target.value)}
                  autoFocus
                />
                <div className="flex gap-2">
                  <button type="submit" className="btn btn-primary flex-1" disabled={disabled}>
                    Save
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary flex-1"
                    onClick={() => setEditingId(null)}
                    disabled={busy}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </li>
          ) : (
            <li key={item.id} className="flex items-center gap-2 px-4 py-2">
              <div className="min-w-0 flex-1">
                <span className={`font-medium ${item.active ? '' : 'text-slate-500'}`}>{item.label}</span>{' '}
                {!item.active && <StatusBadge />}
              </div>
              <button
                type="button"
                className="btn btn-secondary px-3"
                onClick={() => startRename(item)}
                disabled={disabled}
              >
                Rename
              </button>
              <button
                type="button"
                className="btn btn-secondary px-3"
                onClick={() => handleToggle(item)}
                disabled={disabled}
              >
                {item.active ? 'Deactivate' : 'Activate'}
              </button>
            </li>
          ),
        )}
        {items.length === 0 && <li className="px-4 py-3 text-slate-600">No items yet.</li>}
      </ul>

      <form onSubmit={handleAdd} className="border-t border-rime px-4 py-3">
        <label htmlFor={inputId} className="field-label">
          Add to {config.title.toLowerCase()}
        </label>
        <div className="flex gap-2">
          <input
            id={inputId}
            className="field-input"
            value={newLabel}
            onChange={(e) => setNewLabel(e.target.value)}
            placeholder="New name"
          />
          <button type="submit" className="btn btn-primary shrink-0" disabled={disabled || !newLabel.trim()}>
            Add
          </button>
        </div>
      </form>

      {(error || notice) && (
        <div className="px-4 pb-3">
          {error && (
            <p role="alert" className="alert alert-error">
              {error}
            </p>
          )}
          {notice && !error && (
            <p role="status" className="alert alert-success">
              {notice}
            </p>
          )}
        </div>
      )}
    </section>
  );
}
