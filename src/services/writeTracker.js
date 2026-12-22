// Tracks Firestore writes that have not reached the server yet, so the app can
// show "N changes waiting to sync", and decides when a save counts as done.

let pendingCount = 0;
const listeners = new Set();

function notify() {
  listeners.forEach((listener) => listener(pendingCount));
}

export function subscribeToPendingWrites(listener) {
  listeners.add(listener);
  listener(pendingCount);
  return () => listeners.delete(listener);
}

// Wrap every write promise with this. The promise resolves when the server confirms the write.
export function trackWrite(promise) {
  pendingCount += 1;
  notify();
  return promise.finally(() => {
    pendingCount -= 1;
    notify();
  });
}

function logQueuedFailure(error) {
  // A queued write was rejected by the server after the user moved on (for example, permissions).
  console.error('A change saved offline could not be synced:', error);
}

/**
 * Waits for a tracked write.
 * Returns 'saved' when the server confirmed it, or 'queued' when the device is offline
 * (or the server is slow), in which case Firestore keeps the change and syncs it later.
 * Throws if the server rejects the write while we are still waiting.
 */
export async function settleWrite(promise, { timeoutMs = 6000 } = {}) {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    promise.catch(logQueuedFailure);
    return 'queued';
  }

  let timer;
  const timeout = new Promise((resolve) => {
    timer = setTimeout(() => resolve('queued'), timeoutMs);
  });

  try {
    const outcome = await Promise.race([promise.then(() => 'saved'), timeout]);
    if (outcome === 'queued') promise.catch(logQueuedFailure);
    return outcome;
  } finally {
    clearTimeout(timer);
  }
}
