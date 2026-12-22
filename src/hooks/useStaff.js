import { subscribeToStaff } from '../services/staffService';
import { useLiveList } from './useLiveList';

export function useStaff() {
  const { items, loading, error } = useLiveList(subscribeToStaff);
  return { staff: items, loading, error };
}
