import { useCallback } from 'react';
import { useLiveList } from './useLiveList';
import {
  subscribeToPayments,
  subscribeToPaymentsForCustomer,
  subscribeToPaymentsForOrder,
} from '../services/paymentService';

export function usePayments() {
  const { items, loading, error } = useLiveList(subscribeToPayments);
  return { payments: items, loading, error };
}

export function useOrderPayments(orderId) {
  const subscribe = useCallback((onChange, onError) => subscribeToPaymentsForOrder(orderId, onChange, onError), [orderId]);
  const { items, loading, error } = useLiveList(subscribe);
  return { payments: items, loading, error };
}

export function useCustomerPayments(customerId) {
  const subscribe = useCallback(
    (onChange, onError) => subscribeToPaymentsForCustomer(customerId, onChange, onError),
    [customerId],
  );
  const { items, loading, error } = useLiveList(subscribe);
  return { payments: items, loading, error };
}
