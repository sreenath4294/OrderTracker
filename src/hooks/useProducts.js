import { subscribeToProducts } from '../services/productService';
import { useLiveList } from './useLiveList';

export function useProducts() {
  const { items, loading, error } = useLiveList(subscribeToProducts);
  return { products: items, loading, error };
}
