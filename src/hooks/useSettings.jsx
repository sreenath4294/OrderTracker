import { createContext, useContext, useEffect, useState } from 'react';
import { ensureSettingsSeeded, subscribeToSettings } from '../services/settingsService';
import { SETTINGS_KEYS } from '../utils/settingsLists';
import { useOnlineStatus } from './useOnlineStatus';

const EMPTY_LISTS = Object.fromEntries(SETTINGS_KEYS.map((key) => [key, []]));

const SettingsContext = createContext(null);

/**
 * Provides the live settings lists to every page.
 * When an admin is signed in and online, any missing list is created with the defaults.
 */
export function SettingsProvider({ isAdmin, children }) {
  const online = useOnlineStatus();
  const [state, setState] = useState({ lists: EMPTY_LISTS, loading: true, error: '' });

  useEffect(
    () =>
      subscribeToSettings(
        (lists) => setState({ lists, loading: false, error: '' }),
        (err) => {
          console.error(err);
          setState((prev) => ({ ...prev, loading: false, error: 'Could not load settings lists.' }));
        },
      ),
    [],
  );

  useEffect(() => {
    if (!isAdmin || !online) return;
    ensureSettingsSeeded().catch((err) => console.warn('Could not seed settings lists:', err));
  }, [isAdmin, online]);

  return <SettingsContext.Provider value={state}>{children}</SettingsContext.Provider>;
}

export function useSettings() {
  const context = useContext(SettingsContext);
  if (!context) throw new Error('useSettings must be used inside SettingsProvider');
  return context;
}

// True when every list has at least one item.
export function listsReady(lists) {
  return SETTINGS_KEYS.every((key) => (lists[key] ?? []).length > 0);
}
