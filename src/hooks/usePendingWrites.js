import { useEffect, useState } from 'react';
import { subscribeToPendingWrites } from '../services/writeTracker';

// Number of saved changes not yet confirmed by the server.
export function usePendingWrites() {
  const [count, setCount] = useState(0);
  useEffect(() => subscribeToPendingWrites(setCount), []);
  return count;
}
