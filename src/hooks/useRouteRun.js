import { useEffect, useState } from 'react';
import { subscribeToRouteRun } from '../services/routeRunService';
import { subscribeToOrdersForRun } from '../services/orderService';

// A live route run and the orders on it. Pass null to load nothing.
export function useRouteRun(runId) {
  const [run, setRun] = useState({ run: null, loading: Boolean(runId), error: '' });
  const [orders, setOrders] = useState({ orders: [], loading: Boolean(runId) });

  useEffect(() => {
    if (!runId) {
      setRun({ run: null, loading: false, error: '' });
      setOrders({ orders: [], loading: false });
      return undefined;
    }
    setRun({ run: null, loading: true, error: '' });
    setOrders({ orders: [], loading: true });
    const stopRun = subscribeToRouteRun(
      runId,
      (value) => setRun({ run: value, loading: false, error: '' }),
      (err) => {
        console.error(err);
        setRun({ run: null, loading: false, error: 'Could not load this route run.' });
      },
    );
    const stopOrders = subscribeToOrdersForRun(
      runId,
      (value) => setOrders({ orders: value, loading: false }),
      (err) => {
        console.error(err);
        setOrders({ orders: [], loading: false });
      },
    );
    return () => {
      stopRun();
      stopOrders();
    };
  }, [runId]);

  return { run: run.run, orders: orders.orders, loading: run.loading || orders.loading, error: run.error };
}
