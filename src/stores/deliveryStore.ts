import { create } from 'zustand';
import { supabase } from '../lib/supabase';
import type { Delivery, DeliveryStatus } from '../lib/types/database';

interface DeliveryState {
  deliveries: Delivery[];
  isLoading: boolean;
  error: string | null;
  filter: DeliveryStatus | 'all';

  // Computed getters
  filteredDeliveries: () => Delivery[];
  pendingCount: () => number;
  activeCount: () => number;
  completedCount: () => number;
  totalCount: () => number;

  // Actions
  setFilter: (filter: DeliveryStatus | 'all') => void;
  fetchDeliveries: () => Promise<void>;
  updateDeliveryStatus: (deliveryId: string, status: DeliveryStatus) => Promise<{ error: string | null }>;
  markAsDelivered: (deliveryId: string) => Promise<{ error: string | null }>;
  handleRealtimeEvent: (payload: { eventType: string; new: Delivery; old: { id: string } }) => void;
}

export const useDeliveryStore = create<DeliveryState>((set, get) => ({
  deliveries: [],
  isLoading: false,
  error: null,
  filter: 'all',

  filteredDeliveries: () => {
    const { deliveries, filter } = get();
    if (filter === 'all') return deliveries;
    return deliveries.filter((d) => d.status === filter);
  },

  pendingCount: () => get().deliveries.filter((d) => d.status === 'pending' || d.status === 'assigned').length,
  activeCount: () => get().deliveries.filter((d) => d.status === 'in_transit').length,
  completedCount: () => get().deliveries.filter((d) => d.status === 'delivered').length,
  totalCount: () => get().deliveries.length,

  setFilter: (filter) => set({ filter }),

  fetchDeliveries: async () => {
    set({ isLoading: true, error: null });
    const { data, error } = await supabase
      .from('deliveries')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      set({ error: error.message, isLoading: false });
      return;
    }
    set({ deliveries: data ?? [], isLoading: false });
  },

  updateDeliveryStatus: async (deliveryId, status) => {
    const { deliveries } = get();
    const original = deliveries.find((d) => d.id === deliveryId);
    if (!original) return { error: 'Delivery not found' };

    // Optimistic update
    set({
      deliveries: deliveries.map((d) =>
        d.id === deliveryId ? { ...d, status } : d
      ),
    });

    const updates: any = { status };
    if (status === 'delivered') {
      updates.delivered_at = new Date().toISOString();
    }

    const { error } = await (supabase
      .from('deliveries') as any)
      .update(updates)
      .eq('id', deliveryId);

    if (error) {
      // Rollback
      set({
        deliveries: deliveries.map((d) =>
          d.id === deliveryId ? original : d
        ),
      });
      return { error: error.message };
    }
    return { error: null };
  },

  markAsDelivered: async (deliveryId) => {
    return get().updateDeliveryStatus(deliveryId, 'delivered');
  },

  handleRealtimeEvent: (payload) => {
    const { deliveries } = get();

    switch (payload.eventType) {
      case 'INSERT':
        if (!deliveries.find((d) => d.id === payload.new.id)) {
          set({ deliveries: [payload.new, ...deliveries] });
        }
        break;
      case 'UPDATE':
        set({
          deliveries: deliveries.map((d) =>
            d.id === payload.new.id ? payload.new : d
          ),
        });
        break;
      case 'DELETE':
        set({
          deliveries: deliveries.filter((d) => d.id !== payload.old.id),
        });
        break;
    }
  },
}));
