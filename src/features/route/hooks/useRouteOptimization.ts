import { useState, useEffect, useCallback } from 'react';
import { optimizeRoute } from '../services/routeOptimizer';
import { useDeliveryStore } from '../../../stores/deliveryStore';
import { useLocationStore } from '../../../stores/locationStore';
import type { Delivery } from '../../../lib/types/database';

interface RouteState {
  orderedDeliveries: Delivery[];
  totalDistance: number;
  totalDuration: number;
  etas: number[];
  polylineCoordinates: { latitude: number; longitude: number }[];
  isOptimizing: boolean;
  error: string | null;
}

export function useRouteOptimization() {
  const [state, setState] = useState<RouteState>({
    orderedDeliveries: [],
    totalDistance: 0,
    totalDuration: 0,
    etas: [],
    polylineCoordinates: [],
    isOptimizing: false,
    error: null,
  });

  const deliveries = useDeliveryStore((s) => s.deliveries);
  const latitude = useLocationStore((s) => s.latitude);
  const longitude = useLocationStore((s) => s.longitude);

  const activeDeliveries = deliveries.filter(
    (d) => d.status === 'assigned' || d.status === 'in_transit' || d.status === 'pending'
  );

  const optimize = useCallback(async () => {
    if (!latitude || !longitude) {
      setState((prev) => ({ ...prev, error: 'Waiting for location...' }));
      return;
    }

    if (activeDeliveries.length === 0) {
      setState((prev) => ({
        ...prev,
        orderedDeliveries: [],
        totalDistance: 0,
        totalDuration: 0,
        etas: [],
        polylineCoordinates: [],
        error: null,
      }));
      return;
    }

    setState((prev) => ({ ...prev, isOptimizing: true, error: null }));

    try {
      const result = await optimizeRoute(
        { latitude, longitude },
        activeDeliveries
      );

      setState({
        orderedDeliveries: result.orderedDeliveries,
        totalDistance: result.totalDistance,
        totalDuration: result.totalDuration,
        etas: result.etas,
        polylineCoordinates: result.polylineCoordinates,
        isOptimizing: false,
        error: null,
      });
    } catch (err) {
      setState((prev) => ({
        ...prev,
        isOptimizing: false,
        error: err instanceof Error ? err.message : 'Route optimization failed',
      }));
    }
  }, [latitude, longitude, activeDeliveries.length]);

  // Auto-optimize on mount and when deliveries change
  useEffect(() => {
    if (latitude && longitude && activeDeliveries.length > 0) {
      optimize();
    }
  }, [latitude, longitude, activeDeliveries.length]);

  return {
    ...state,
    optimize,
    activeDeliveryCount: activeDeliveries.length,
  };
}
