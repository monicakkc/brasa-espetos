import { useCallback, useEffect, useRef, useState } from "react";
import {
  fetchAllOrders,
  subscribeToOrders,
  updateOrderStatus,
} from "@/lib/orders";
import type { OrderStatus, OrderView } from "@/types";

interface LoadOptions {
  silent?: boolean;
}

/**
 * Feed de pedidos do painel administrativo.
 * Recarrega automaticamente a cada evento de tempo real (Supabase) ou
 * alteração no localStorage (modo demo).
 */
export function useAdminOrders() {
  const [orders, setOrders] = useState<OrderView[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [live, setLive] = useState(false);
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);
  const ordersRef = useRef<OrderView[]>([]);

  useEffect(() => {
    ordersRef.current = orders;
  }, [orders]);

  const load = useCallback(async (options: LoadOptions = {}) => {
    if (options.silent) setRefreshing(true);
    else setLoading(true);

    try {
      const next = await fetchAllOrders();
      setOrders(next);
      setError(null);
      setUpdatedAt(new Date());
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "Não foi possível carregar os pedidos.",
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    setLive(true);
    const unsubscribe = subscribeToOrders(() => {
      void load({ silent: true });
    });
    return () => {
      setLive(false);
      unsubscribe();
    };
  }, [load]);

  const changeStatus = useCallback(
    async (orderId: string, status: OrderStatus, observacao?: string) => {
      const previous = ordersRef.current;
      setOrders((current) =>
        current.map((order) =>
          order.id === orderId ? { ...order, status } : order,
        ),
      );

      try {
        await updateOrderStatus(orderId, status, observacao);
        await load({ silent: true });
      } catch (changeError) {
        setOrders(previous);
        throw changeError;
      }
    },
    [load],
  );

  return {
    orders,
    loading,
    refreshing,
    error,
    live,
    updatedAt,
    refresh: load,
    changeStatus,
  };
}
