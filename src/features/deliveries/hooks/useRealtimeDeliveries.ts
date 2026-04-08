import { useEffect } from 'react';
import { supabase } from '../../../lib/supabase';
import { useDeliveryStore } from '../../../stores/deliveryStore';
import { useAuthStore } from '../../../stores/authStore';
import type { Delivery } from '../../../lib/types/database';

export function useRealtimeDeliveries() {
  const { handleRealtimeEvent, fetchDeliveries } = useDeliveryStore();
  const user = useAuthStore((s) => s.user);

  useEffect(() => {
    if (!user) return;

    // Initial fetch
    fetchDeliveries();

    // Subscribe to realtime changes
    const channel = supabase
      .channel('deliveries-realtime')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'deliveries',
          filter: `driver_id=eq.${user.id}`,
        },
        (payload) => {
          handleRealtimeEvent({
            eventType: payload.eventType,
            new: payload.new as Delivery,
            old: payload.old as { id: string },
          });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user?.id]);
}
