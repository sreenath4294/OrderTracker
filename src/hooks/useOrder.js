import { useEffect, useState } from 'react';
import { subscribeToOrder } from '../services/orderService';

// Live single order. order is null when it does not exist.
export function useOrder(orderId) {
  const [state, setState] = useState({ order: null, loading: Boolean(orderId), error: '' });

  useEffect(() => {
    if (!orderId) return undefined;
    setState({ order: null, loading: true, error: '' });
    return subscribeToOrder(
      orderId,
      (order) => setState({ order, loading: false, error: '' }),
      (err) => {
        console.error(err);
        setState({ order: null, loading: false, error: 'Could not load this order.' });
      },
    );
  }, [orderId]);

  return state;
}
