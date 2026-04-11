import React, { useCallback, useEffect, useRef } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
  Animated,
  Easing,
  Linking,
  Platform,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { RouteMap } from '../components/RouteMap';
import { StopCard } from '../components/StopCard';
import { EmptyState } from '../../../components/ui/EmptyState';
import { Icon } from '../../../components/ui/Icon';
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
import { ErrorBoundary } from '../../../components/ErrorBoundary';

// Wraps RouteMap in an ErrorBoundary so Google Maps crash doesn't kill the app
function MapFallback(props: React.ComponentProps<typeof RouteMap>) {
  const stopCount = props.orderedDeliveries.length;
  return (
    <ErrorBoundary
      fallback={
        <View style={{ flex: 1, backgroundColor: '#E8F0FE', alignItems: 'center', justifyContent: 'center', padding: Spacing.xl }}>
          <View style={{ width: 80, height: 80, borderRadius: 40, backgroundColor: Colors.primaryBg, alignItems: 'center', justifyContent: 'center', marginBottom: Spacing.lg, ...Shadows.md }}>
            <Icon name="map" size={36} color={Colors.primary} />
          </View>
          <Text style={{ fontSize: FontSize.lg, fontWeight: FontWeight.bold, color: Colors.text, marginBottom: Spacing.xs }}>
            Route Calculated
          </Text>
          <Text style={{ fontSize: FontSize.md, color: Colors.textSecondary, textAlign: 'center', lineHeight: 22 }}>
            {stopCount} stops optimised via OSRM{'\n'}See the ordered list below
          </Text>
          {props.driverLocation && (
            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: Spacing.md, backgroundColor: Colors.white, paddingHorizontal: Spacing.lg, paddingVertical: Spacing.sm, borderRadius: BorderRadius.full, ...Shadows.sm }}>
              <Icon name="navigation" size={14} color={Colors.delivered} />
              <Text style={{ fontSize: FontSize.sm, color: Colors.delivered, fontWeight: FontWeight.semibold, marginLeft: Spacing.xs }}>
                GPS Active
              </Text>
            </View>
          )}
        </View>
      }
    >
      <RouteMap {...props} />
    </ErrorBoundary>
  );
}

function SpinningIcon({ isSpinning }: { isSpinning: boolean }) {
  const spinAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (isSpinning) {
      Animated.loop(
        Animated.timing(spinAnim, {
          toValue: 1,
          duration: 800,
          easing: Easing.linear,
          useNativeDriver: true,
        })
      ).start();
    } else {
      spinAnim.setValue(0);
    }
  }, [isSpinning, spinAnim]);

  const rotation = spinAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  return (
    <Animated.View style={{ transform: [{ rotate: rotation }] }}>
      <Icon name={isSpinning ? 'loader' : 'refresh-cw'} size={14} color={isSpinning ? Colors.textSecondary : Colors.primary} />
    </Animated.View>
  );
}

function LoadingOverlay() {
  const bounceAnim = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 200,
      useNativeDriver: true,
    }).start();

    Animated.loop(
      Animated.sequence([
        Animated.timing(bounceAnim, {
          toValue: -12,
          duration: 500,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(bounceAnim, {
          toValue: 0,
          duration: 500,
          easing: Easing.in(Easing.quad),
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, [bounceAnim, fadeAnim]);

  return (
    <Animated.View style={[styles.loadingOverlay, { opacity: fadeAnim }]}>
      <Animated.View style={[styles.loadingTruck, { transform: [{ translateY: bounceAnim }] }]}>
        <Icon name="truck" size={48} color={Colors.primary} />
      </Animated.View>
      <Text style={styles.loadingTitle}>Optimizing route...</Text>
      <Text style={styles.loadingSubtitle}>Finding the fastest path</Text>
      <ActivityIndicator
        size="small"
        color={Colors.primary}
        style={{ marginTop: Spacing.sm }}
      />
    </Animated.View>
  );
}

export function OptimisedRouteScreen() {
  const insets = useSafeAreaInsets();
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
  const startDelivery = useDeliveryStore((s) => s.startDelivery);
  const completedCount = useDeliveryStore((s) => s.completedCount);
  const totalCount = useDeliveryStore((s) => s.totalCount);
  const latitude = useLocationStore((s) => s.latitude);
  const longitude = useLocationStore((s) => s.longitude);

  const driverLocation =
    latitude && longitude ? { latitude, longitude } : null;

  const handleMarkDelivered = useCallback(
    (deliveryId: string) => {
      const delivery = orderedDeliveries.find((d) => d.id === deliveryId);
      Alert.alert(
        'Confirm Delivery',
        `Mark ${delivery?.order_id ?? 'this delivery'} as delivered?\n\nThe route will be re-optimised for remaining stops.`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Confirm',
            onPress: async () => {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              await markAsDelivered(deliveryId);
              setTimeout(() => optimize(), 500);
            },
          },
        ]
      );
    },
    [markAsDelivered, optimize, orderedDeliveries]
  );

  const handleStartDelivery = useCallback(
    async (deliveryId: string) => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      await startDelivery(deliveryId);
    },
    [startDelivery]
  );

  const handleStartNavigation = useCallback(() => {
    if (orderedDeliveries.length === 0) return;
    const first = orderedDeliveries[0];
    const encodedAddress = encodeURIComponent(first.address);

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    if (Platform.OS === 'ios') {
      Linking.openURL(
        `maps://app?daddr=${first.latitude},${first.longitude}&q=${encodedAddress}`
      );
    } else {
      Linking.openURL(
        `google.navigation:q=${first.latitude},${first.longitude}`
      );
    }
  }, [orderedDeliveries]);

  const remaining = activeDeliveryCount;

  return (
    <View style={styles.container}>
      {/* Map section - top 55% */}
      <View style={styles.mapContainer}>
        <MapFallback
          driverLocation={driverLocation}
          orderedDeliveries={orderedDeliveries}
          polylineCoordinates={polylineCoordinates}
        />

        {/* Overlay stats bar */}
        {orderedDeliveries.length > 0 && (
          <View style={styles.statsBar} accessibilityRole="summary">
            <View
              style={styles.stat}
              accessible
              accessibilityLabel={`Distance: ${formatDistance(totalDistance)}`}
            >
              <Icon name="ruler" size={16} color={Colors.textSecondary} />
              <Text style={styles.statValue}>
                {formatDistance(totalDistance)}
              </Text>
              <Text style={styles.statLabel}>Distance</Text>
            </View>
            <View style={styles.statDivider} />
            <View
              style={styles.stat}
              accessible
              accessibilityLabel={`Estimated time: ${formatDuration(totalDuration)}`}
            >
              <Icon name="timer" size={16} color={Colors.textSecondary} />
              <Text style={styles.statValue}>
                {formatDuration(totalDuration)}
              </Text>
              <Text style={styles.statLabel}>Est. Time</Text>
            </View>
            <View style={styles.statDivider} />
            <View
              style={styles.stat}
              accessible
              accessibilityLabel={`${completedCount()} of ${totalCount()} delivered`}
            >
              <Icon name="package" size={16} color={Colors.textSecondary} />
              <Text style={styles.statValue}>
                {completedCount()}/{totalCount()}
              </Text>
              <Text style={styles.statLabel}>Delivered</Text>
            </View>
          </View>
        )}

        {/* Start Navigation FAB */}
        {orderedDeliveries.length > 0 && (
          <TouchableOpacity
            style={styles.navFab}
            onPress={handleStartNavigation}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel="Start navigation to first stop"
          >
            <Icon name="navigation" size={16} color={Colors.white} />
            <Text style={styles.navFabText}>Navigate</Text>
          </TouchableOpacity>
        )}

        {isOptimizing && <LoadingOverlay />}
      </View>

      {/* Stops list - bottom 45% */}
      <View style={styles.stopsContainer}>
        <View style={styles.stopsHeader}>
          <View>
            <Text style={styles.stopsTitle} accessibilityRole="header">
              Route Stops ({activeDeliveryCount})
            </Text>
            {remaining > 0 && (
              <Text style={styles.stopsRemaining}>
                {remaining} stop{remaining !== 1 ? 's' : ''} remaining
              </Text>
            )}
          </View>
          <TouchableOpacity
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              optimize();
            }}
            style={[
              styles.reoptimizeButton,
              isOptimizing && styles.reoptimizeButtonDisabled,
            ]}
            disabled={isOptimizing}
            accessibilityRole="button"
            accessibilityLabel="Re-optimise route"
            accessibilityHint="Recalculates the optimal delivery route"
          >
            <SpinningIcon isSpinning={isOptimizing} />
            <Text
              style={[
                styles.reoptimizeText,
                isOptimizing && styles.reoptimizeTextDisabled,
              ]}
            >
              {' '}
              Re-optimise
            </Text>
          </TouchableOpacity>
        </View>

        {error && (
          <View style={styles.errorBanner}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        {orderedDeliveries.length === 0 && !isOptimizing && activeDeliveryCount === 0 ? (
          <EmptyState
            illustration={<Icon name="check-circle" size={48} color={Colors.delivered} />}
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
                onStartDelivery={() => handleStartDelivery(item.id)}
                isFirst={index === 0}
              />
            )}
            contentContainerStyle={[
              styles.stopsListContent,
              {
                paddingBottom:
                  Spacing.lg + Spacing.md,
              },
            ]}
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
    backgroundColor: 'rgba(255, 255, 255, 0.97)',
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
  navFab: {
    position: 'absolute',
    top: Spacing.md,
    right: Spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primary,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    borderRadius: BorderRadius.full,
    ...Shadows.lg,
  },
  navFabText: {
    color: Colors.white,
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingTruck: {
    marginBottom: Spacing.md,
  },
  loadingTitle: {
    fontSize: FontSize.lg,
    fontWeight: FontWeight.semibold,
    color: Colors.text,
  },
  loadingSubtitle: {
    marginTop: Spacing.xs,
    fontSize: FontSize.sm,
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
  stopsRemaining: {
    fontSize: FontSize.xs,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  reoptimizeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.xs,
    paddingHorizontal: Spacing.md,
    backgroundColor: Colors.primaryBg,
    borderRadius: BorderRadius.full,
  },
  reoptimizeButtonDisabled: {
    opacity: 0.6,
  },
  reoptimizeText: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.medium,
    color: Colors.primary,
  },
  reoptimizeTextDisabled: {
    color: Colors.textSecondary,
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
  },
});
