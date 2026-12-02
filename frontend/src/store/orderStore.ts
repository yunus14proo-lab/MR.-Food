'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { fetchOrder } from '@/services/api';
import type { DataSource, Order, OrderStatus } from '@/types';

export interface OrderHistoryEntry {
  publicId: string;
  total: number;
  itemsCount: number;
  status: OrderStatus;
  statusLabel: string;
  createdAt: string | null;
  source: DataSource;
}

interface OrderState {
  history: OrderHistoryEntry[];
  lastOrder: Order | null;

  remember: (order: Order, source: DataSource) => void;
  refresh: (publicId: string) => Promise<void>;
  clearHistory: () => void;
}

export const useOrderStore = create<OrderState>()(
  persist(
    (set, get) => ({
      history: [],
      lastOrder: null,

      remember: (order, source) => {
        const entry: OrderHistoryEntry = {
          publicId: order.publicId,
          total: order.totals.total,
          itemsCount: order.items.reduce((sum, item) => sum + item.quantity, 0),
          status: order.status,
          statusLabel: order.statusLabel,
          createdAt: order.createdAt,
          source,
        };

        set((state) => ({
          lastOrder: order,
          history: [entry, ...state.history.filter((item) => item.publicId !== entry.publicId)].slice(0, 20),
        }));
      },

      refresh: async (publicId) => {
        const { order } = await fetchOrder(publicId);
        if (!order) return;
        set((state) => ({
          history: state.history.map((item) =>
            item.publicId === publicId
              ? { ...item, status: order.status, statusLabel: order.statusLabel, total: order.totals.total }
              : item,
          ),
          lastOrder: get().lastOrder?.publicId === publicId ? order : get().lastOrder,
        }));
      },

      clearHistory: () => set({ history: [], lastOrder: null }),
    }),
    {
      name: 'mrfood.orders.v1',
      partialize: (state) => ({ history: state.history }),
      version: 1,
    },
  ),
);
