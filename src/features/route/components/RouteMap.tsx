import React, { useRef, useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  Easing,
  TouchableOpacity,
} from 'react-native';
import MapView, {
  Marker,
  Polyline,
  Circle,
  Callout,
  MAP_TYPES,
} from 'react-native-maps';
import { Colors, Spacing, BorderRadius, FontWeight, FontSize, Shadows } from '../../../lib/constants';
import { Icon } from '../../../components/ui/Icon';
import type { Delivery } from '../../../lib/types/database';

interface RouteMapProps {
  driverLocation: { latitude: number; longitude: number } | null;
  orderedDeliveries: Delivery[];
  polylineCoordinates: { latitude: number; longitude: number }[];
}

function PulsingDriverMarker() {
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const opacityAnim = useRef(new Animated.Value(0.4)).current;

  useEffect(() => {
    Animated.loop(
      Animated.parallel([
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.8,
            duration: 1500,
            easing: Easing.out(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 0,
            useNativeDriver: true,
          }),
        ]),
        Animated.sequence([
          Animated.timing(opacityAnim, {
            toValue: 0,
            duration: 1500,
            easing: Easing.out(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(opacityAnim, {
            toValue: 0.4,
            duration: 0,
            useNativeDriver: true,
          }),
        ]),
      ])
    ).start();
  }, [pulseAnim, opacityAnim]);

  return (
    <View style={styles.driverMarkerWrapper}>
      <Animated.View
        style={[
          styles.driverPulse,
          {
            transform: [{ scale: pulseAnim }],
            opacity: opacityAnim,
          },
        ]}
      />
      <View style={styles.driverMarker}>
        <View style={styles.driverDot} />
      </View>
    </View>
  );
}

function DeliveryMarkerView({ index }: { index: number }) {
  return (
    <View style={styles.markerContainer}>
      <View style={styles.markerBubble}>
        <Text style={styles.numberText}>{index + 1}</Text>
      </View>
      <View style={styles.markerArrow} />
    </View>
  );
}

export function RouteMap({
  driverLocation,
  orderedDeliveries,
  polylineCoordinates,
}: RouteMapProps) {
  const mapRef = useRef<MapView>(null);
  const [mapType, setMapType] = useState<'standard' | 'satellite'>('standard');

  const toggleMapType = useCallback(() => {
    setMapType((prev) => (prev === 'standard' ? 'satellite' : 'standard'));
  }, []);

  useEffect(() => {
    if (!mapRef.current) return;

    const points: { latitude: number; longitude: number }[] = [];
    if (driverLocation) points.push(driverLocation);
    orderedDeliveries.forEach((d) =>
      points.push({ latitude: d.latitude, longitude: d.longitude })
    );

    if (points.length > 0) {
      mapRef.current.fitToCoordinates(points, {
        edgePadding: { top: 60, right: 60, bottom: 80, left: 60 },
        animated: true,
      });
    }
  }, [driverLocation, orderedDeliveries]);

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        style={styles.map}
        mapType={mapType}
        initialRegion={{
          latitude: driverLocation?.latitude ?? 49.2827,
          longitude: driverLocation?.longitude ?? -123.1207,
          latitudeDelta: 0.05,
          longitudeDelta: 0.05,
        }}
        showsUserLocation={false}
        showsMyLocationButton={false}
      >
        {/* Driver location */}
        {driverLocation && (
          <>
            <Circle
              center={driverLocation}
              radius={80}
              fillColor="rgba(37, 99, 235, 0.08)"
              strokeColor="rgba(37, 99, 235, 0.2)"
              strokeWidth={1}
            />
            <Marker
              coordinate={driverLocation}
              anchor={{ x: 0.5, y: 0.5 }}
              title="Your Location"
            >
              <PulsingDriverMarker />
            </Marker>
          </>
        )}

        {/* Route polyline shadow */}
        {polylineCoordinates.length > 1 && (
          <Polyline
            coordinates={polylineCoordinates}
            strokeColor="rgba(0, 0, 0, 0.1)"
            strokeWidth={7}
            lineDashPattern={[0]}
          />
        )}

        {/* Route polyline */}
        {polylineCoordinates.length > 1 && (
          <Polyline
            coordinates={polylineCoordinates}
            strokeColor={Colors.routeLine}
            strokeWidth={4}
            lineDashPattern={[0]}
          />
        )}

        {/* Delivery markers */}
        {orderedDeliveries.map((delivery, index) => (
          <Marker
            key={delivery.id}
            coordinate={{
              latitude: delivery.latitude,
              longitude: delivery.longitude,
            }}
            anchor={{ x: 0.5, y: 1 }}
          >
            <DeliveryMarkerView index={index} />
            <Callout tooltip={false}>
              <View style={styles.callout}>
                <Text style={styles.calloutNumber}>Stop {index + 1}</Text>
                <Text style={styles.calloutTitle}>
                  {delivery.customer_name}
                </Text>
                <Text style={styles.calloutAddress}>{delivery.address}</Text>
              </View>
            </Callout>
          </Marker>
        ))}
      </MapView>

      {/* Map type toggle */}
      <TouchableOpacity
        style={styles.mapTypeToggle}
        onPress={toggleMapType}
        activeOpacity={0.8}
        accessibilityRole="button"
        accessibilityLabel={`Switch to ${mapType === 'standard' ? 'satellite' : 'standard'} view`}
      >
        <Icon name={mapType === 'standard' ? 'satellite' : 'map'} size={20} color={Colors.text} />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  map: {
    flex: 1,
  },
  driverMarkerWrapper: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  driverPulse: {
    position: 'absolute',
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(37, 99, 235, 0.25)',
  },
  driverMarker: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(37, 99, 235, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  driverDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: Colors.driverDot,
    borderWidth: 2.5,
    borderColor: Colors.white,
  },
  markerContainer: {
    alignItems: 'center',
  },
  markerBubble: {
    backgroundColor: Colors.primary,
    borderRadius: 18,
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: Colors.white,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 6,
  },
  markerArrow: {
    width: 0,
    height: 0,
    borderLeftWidth: 6,
    borderRightWidth: 6,
    borderTopWidth: 8,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderTopColor: Colors.white,
    marginTop: -1,
  },
  numberText: {
    color: Colors.white,
    fontSize: 15,
    fontWeight: '800',
    textAlign: 'center',
  },
  callout: {
    padding: 10,
    minWidth: 170,
    maxWidth: 240,
  },
  calloutNumber: {
    fontWeight: '700',
    fontSize: 11,
    color: Colors.primary,
    marginBottom: 2,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  calloutTitle: {
    fontWeight: '600',
    fontSize: 14,
    color: Colors.text,
    marginBottom: 3,
  },
  calloutAddress: {
    fontSize: 12,
    color: Colors.textSecondary,
    lineHeight: 16,
  },
  mapTypeToggle: {
    position: 'absolute',
    top: Spacing.md,
    left: Spacing.md,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadows.md,
  },
});
