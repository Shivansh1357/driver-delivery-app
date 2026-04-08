import React, { useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
} from 'react-native';
import { RouteMap } from '../components/RouteMap';
import { StopCard } from '../components/StopCard';
import { EmptyState } from '../../../components/ui/EmptyState';
import { useDriverLocation } from '../hooks/useDriverLocation';
import { useRouteOptimization } from '../hooks/useRouteOptimization';
import { useDeliveryStore } from '../../../stores/deliveryStore';
import { useLocationStore } from '../../../stores/locationStore';
import { formatDistance, formatDuration } from '../services/routeOptimizer';
import {
  Colors,
  FontSize,
  FontWeight,
  Spacing,
  BorderRadius,
  Shadows,
} from '../../../lib/constants';
import * as Haptics from 'expo-haptics';

export function OptimisedRouteScreen() {
  useDriverLocation();

  const {
    orderedDeliveries,
    totalDistance,
    totalDuration,
    etas,
    polylineCoordinates,
    isOptimizing,
    error,
    optimize,
    activeDeliveryCount,
  } = useRouteOptimization();

  const markAsDelivered = useDeliveryStore((s) => s.markAsDelivered);
  const completedCount = useDeliveryStore((s) => s.completedCount);
  const totalCount = useDeliveryStore((s) => s.totalCount);
  const latitude = useLocationStore((s) => s.latitude);
  const longitude = useLocationStore((s) => s.longitude);

  const driverLocation =
    latitude && longitude ? { latitude, longitude } : null;

  const handleMarkDelivered = useCallback(
    async (deliveryId: string) => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      await markAsDelivered(deliveryId);
    },
    [markAsDelivered]
  );

  return (
    <View style={styles.container}>
      {/* Map section - top 55% */}
      <View style={styles.mapContainer}>
        <RouteMap
          driverLocation={driverLocation}
          orderedDeliveries={orderedDeliveries}
          polylineCoordinates={polylineCoordinates}
        />

        {/* Overlay stats bar */}
        {orderedDeliveries.length > 0 && (
          <View style={styles.statsBar}>
            <View style={styles.stat}>
              <Text style={styles.statValue}>{formatDistance(totalDistance)}</Text>
              <Text style={styles.statLabel}>Distance</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.stat}>
              <Text style={styles.statValue}>{formatDuration(totalDuration)}</Text>
              <Text style={styles.statLabel}>Est. Time</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.stat}>
              <Text style={styles.statValue}>
                {completedCount()}/{totalCount()}
              </Text>
              <Text style={styles.statLabel}>Delivered</Text>
            </View>
          </View>
        )}

        {isOptimizing && (
          <View style={styles.loadingOverlay}>
            <ActivityIndicator size="large" color={Colors.primary} />
            <Text style={styles.loadingText}>Optimizing route...</Text>
          </View>
        )}
      </View>

      {/* Stops list - bottom 45% */}
      <View style={styles.stopsContainer}>
        <View style={styles.stopsHeader}>
          <Text style={styles.stopsTitle}>
            Route Stops ({activeDeliveryCount})
          </Text>
          <TouchableOpacity
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              optimize();
            }}
            style={styles.reoptimizeButton}
          >
            <Text style={styles.reoptimizeText}>🔄 Re-optimise</Text>
          </TouchableOpacity>
        </View>

        {error && (
          <View style={styles.errorBanner}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        {orderedDeliveries.length === 0 ? (
          <EmptyState
            icon="✅"
            title="All deliveries completed!"
            description="Great job! You've completed all your deliveries."
          />
        ) : (
          <FlatList
            data={orderedDeliveries}
            keyExtractor={(item) => item.id}
            renderItem={({ item, index }) => (
              <StopCard
                delivery={item}
                index={index}
                eta={etas[index] || 0}
                onMarkDelivered={() => handleMarkDelivered(item.id)}
                isFirst={index === 0}
              />
            )}
            contentContainerStyle={styles.stopsListContent}
            showsVerticalScrollIndicator={false}
          />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  mapContainer: {
    flex: 0.55,
    position: 'relative',
  },
  statsBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
    borderTopLeftRadius: BorderRadius.xl,
    borderTopRightRadius: BorderRadius.xl,
    ...Shadows.md,
  },
  stat: {
    flex: 1,
    alignItems: 'center',
  },
  statValue: {
    fontSize: FontSize.lg,
    fontWeight: FontWeight.bold,
    color: Colors.text,
  },
  statLabel: {
    fontSize: FontSize.xs,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  statDivider: {
    width: 1,
    backgroundColor: Colors.border,
    marginVertical: 4,
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    marginTop: Spacing.sm,
    fontSize: FontSize.md,
    color: Colors.textSecondary,
  },
  stopsContainer: {
    flex: 0.45,
    backgroundColor: Colors.background,
  },
  stopsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  stopsTitle: {
    fontSize: FontSize.lg,
    fontWeight: FontWeight.bold,
    color: Colors.text,
  },
  reoptimizeButton: {
    paddingVertical: Spacing.xs,
    paddingHorizontal: Spacing.md,
    backgroundColor: Colors.primaryBg,
    borderRadius: BorderRadius.full,
  },
  reoptimizeText: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.medium,
    color: Colors.primary,
  },
  errorBanner: {
    backgroundColor: Colors.errorBg,
    padding: Spacing.md,
    marginHorizontal: Spacing.lg,
    marginTop: Spacing.sm,
    borderRadius: BorderRadius.sm,
  },
  errorText: {
    fontSize: FontSize.sm,
    color: Colors.error,
    textAlign: 'center',
  },
  stopsListContent: {
    paddingLeft: Spacing.md,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.xxxl,
  },
});
