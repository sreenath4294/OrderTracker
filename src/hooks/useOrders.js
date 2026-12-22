import { subscribeToOrders } from '../services/orderService';
import { useLiveList } from './useLiveList';

export function useOrders() {
  const { items, loading, error } = useLiveList(subscribeToOrders);
  return { orders: items, loading, error };
}
