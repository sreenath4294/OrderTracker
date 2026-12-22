import { subscribeToRoutes } from '../services/routeService';
import { useLiveList } from './useLiveList';

export function useRoutes() {
  const { items, loading, error } = useLiveList(subscribeToRoutes);
  return { routes: items, loading, error };
}
