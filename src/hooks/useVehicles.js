import { subscribeToVehicles } from '../services/vehicleService';
import { useLiveList } from './useLiveList';

export function useVehicles() {
  const { items, loading, error } = useLiveList(subscribeToVehicles);
  return { vehicles: items, loading, error };
}
