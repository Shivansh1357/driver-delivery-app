import React, { useRef, useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import MapView, { Marker, Polyline, Circle, Callout } from 'react-native-maps';
import { Colors } from '../../../lib/constants';
import type { Delivery } from '../../../lib/types/database';

interface RouteMapProps {
  driverLocation: { latitude: number; longitude: number } | null;
  orderedDeliveries: Delivery[];
  polylineCoordinates: { latitude: number; longitude: number }[];
}

export function RouteMap({
  driverLocation,
  orderedDeliveries,
  polylineCoordinates,
}: RouteMapProps) {
  const mapRef = useRef<MapView>(null);

  useEffect(() => {
    if (!mapRef.current) return;

    const points: { latitude: number; longitude: number }[] = [];
    if (driverLocation) points.push(driverLocation);
    orderedDeliveries.forEach((d) =>
      points.push({ latitude: d.latitude, longitude: d.longitude })
    );

    if (points.length > 0) {
      mapRef.current.fitToCoordinates(points, {
        edgePadding: { top: 60, right: 60, bottom: 60, left: 60 },
        animated: true,
      });
    }
  }, [driverLocation, orderedDeliveries]);

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        style={styles.map}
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
              fillColor="rgba(37, 99, 235, 0.1)"
              strokeColor="rgba(37, 99, 235, 0.3)"
              strokeWidth={1}
            />
            <Marker
              coordinate={driverLocation}
              anchor={{ x: 0.5, y: 0.5 }}
              title="Your Location"
            >
              <View style={styles.driverMarker}>
                <View style={styles.driverDot} />
              </View>
            </Marker>
          </>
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
            anchor={{ x: 0.5, y: 0.5 }}
          >
            <View style={styles.markerContainer}>
              <View style={styles.markerBubble}>
                <Text style={styles.numberText}>{index + 1}</Text>
              </View>
            </View>
            <Callout>
              <View style={styles.callout}>
                <Text style={styles.calloutTitle}>{delivery.customer_name}</Text>
                <Text style={styles.calloutAddress}>{delivery.address}</Text>
              </View>
            </Callout>
          </Marker>
        ))}
      </MapView>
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
    backgroundColor: Colors.markerDefault,
    borderRadius: 16,
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2.5,
    borderColor: Colors.white,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  numberText: {
    color: Colors.white,
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'center',
  },
  callout: {
    padding: 8,
    minWidth: 150,
  },
  calloutTitle: {
    fontWeight: '600',
    fontSize: 14,
    marginBottom: 2,
  },
  calloutAddress: {
    fontSize: 12,
    color: '#666',
  },
});
