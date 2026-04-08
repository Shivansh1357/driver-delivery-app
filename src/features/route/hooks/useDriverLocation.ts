import { useEffect, useRef } from 'react';
import * as Location from 'expo-location';
import { useLocationStore } from '../../../stores/locationStore';

export function useDriverLocation() {
  const { setLocation, setTracking, setPermission } = useLocationStore();
  const watchRef = useRef<Location.LocationSubscription | null>(null);

  useEffect(() => {
    let mounted = true;

    const startTracking = async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (!mounted) return;

      if (status !== 'granted') {
        setPermission(false);
        return;
      }

      setPermission(true);

      // Get initial location
      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });
      if (!mounted) return;

      setLocation(
        location.coords.latitude,
        location.coords.longitude,
        location.coords.heading,
        location.coords.accuracy
      );

      // Watch position
      watchRef.current = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.High,
          timeInterval: 5000,
          distanceInterval: 10,
        },
        (loc) => {
          if (!mounted) return;
          setLocation(
            loc.coords.latitude,
            loc.coords.longitude,
            loc.coords.heading,
            loc.coords.accuracy
          );
        }
      );

      setTracking(true);
    };

    startTracking();

    return () => {
      mounted = false;
      watchRef.current?.remove();
      setTracking(false);
    };
  }, []);
}
