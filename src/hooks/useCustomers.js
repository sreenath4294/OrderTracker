import { subscribeToCustomers } from '../services/customerService';
import { useLiveList } from './useLiveList';

export function useCustomers() {
  const { items, loading, error } = useLiveList(subscribeToCustomers);
  return { customers: items, loading, error };
}
