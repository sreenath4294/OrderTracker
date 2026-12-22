import { subscribeToRouteRuns } from '../services/routeRunService';
import { useLiveList } from './useLiveList';

export function useRouteRuns() {
  const { items, loading, error } = useLiveList(subscribeToRouteRuns);
  return { runs: items, loading, error };
}
