import { useMemo } from 'react';
import { subscribeToProducts } from '../services/productService';
import { todayISO } from '../utils/dates';
import { currentPrice } from '../utils/productPricing';
import { useLiveList } from './useLiveList';

// Products with `price` set to the price in effect today. priceHistory stays as stored.
export function useProducts() {
  const { items, loading, error } = useLiveList(subscribeToProducts);
  const today = todayISO();
  const products = useMemo(() => items.map((p) => ({ ...p, price: currentPrice(p, today) })), [items, today]);
  return { products, loading, error };
}
