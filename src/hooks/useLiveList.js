import { useEffect, useState } from 'react';

/**
 * Subscribes to a live Firestore list through a service function
 * subscribe(onChange, onError) => unsubscribe.
 * Returns { items, loading, error }.
 */
export function useLiveList(subscribe) {
  const [state, setState] = useState({ items: [], loading: true, error: '' });

  useEffect(() => {
    const unsubscribe = subscribe(
      (items) => setState({ items, loading: false, error: '' }),
      (err) => {
        console.error(err);
        setState((prev) => ({ ...prev, loading: false, error: 'Could not load the list. Check your connection and reload the page.' }));
      },
    );
    return unsubscribe;
  }, [subscribe]);

  return state;
}
