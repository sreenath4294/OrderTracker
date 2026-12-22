import { useCallback, useState } from 'react';

// Remembered on this device: whether the side menu stays open on tablets and computers.
const STORAGE_KEY = 'frozenOrders.sidebarPinned';

function readPinned() {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function useSidebarPreference() {
  const [pinned, setPinnedState] = useState(readPinned);

  const setPinned = useCallback((value) => {
    setPinnedState(value);
    try {
      window.localStorage.setItem(STORAGE_KEY, String(value));
    } catch {
      // Storage may be unavailable (private browsing). The setting still works for this visit.
    }
  }, []);

  return { pinned, setPinned };
}
