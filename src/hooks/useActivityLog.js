import { useEffect, useState } from 'react';
import { subscribeToActivityLog } from '../services/orderService';

export function useActivityLog(orderId) {
  const [state, setState] = useState({ entries: [], loading: true, error: '' });

  useEffect(() => {
    setState({ entries: [], loading: true, error: '' });
    return subscribeToActivityLog(
      orderId,
      (entries) => setState({ entries, loading: false, error: '' }),
      (err) => {
        console.error(err);
        setState({ entries: [], loading: false, error: 'Could not load the activity log.' });
      },
    );
  }, [orderId]);

  return state;
}
