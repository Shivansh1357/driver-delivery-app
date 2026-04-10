import React, { useCallback, useEffect, useRef } from 'react';
import {
  View,
  Text,
  FlatList,
  ScrollView,
  StyleSheet,
  RefreshControl,
  TouchableOpacity,
  Animated,
  Easing,
  Alert,
} from 'react-native';
import { useSafeAreaInsets, SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { DeliveryCard } from '../components/DeliveryCard';
import { DeliveryCardSkeleton } from '../components/DeliveryCardSkeleton';
import { EmptyState } from '../../../components/ui/EmptyState';
import { Icon } from '../../../components/ui/Icon';
import { Avatar } from '../../../components/ui/Avatar';
import type { IconName } from '../../../components/ui/Icon';
import { useRealtimeDeliveries } from '../hooks/useRealtimeDeliveries';
import { useDeliveryStore } from '../../../stores/deliveryStore';
import { useAuthStore } from '../../../stores/authStore';
import { Colors, FontSize, FontWeight, Spacing, BorderRadius, Shadows } from '../../../lib/constants';
import type { DeliveryStatus } from '../../../lib/types/database';
import * as Haptics from 'expo-haptics';

type MainStackParamList = {
  Deliveries: undefined;
  DeliveryDetail: { deliveryId: string };
  OptimisedRoute: undefined;
  Profile: undefined;
};

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

const FILTER_EMPTY_MESSAGES: Record<string, { iconName: IconName; title: string; description: string }> = {
  all: {
    iconName: 'mail-open',
    title: 'No deliveries yet',
    description: 'New deliveries will appear here once they are assigned to you.',
  },
  assigned: {
    iconName: 'clipboard-list',
    title: 'No assigned deliveries',
    description: 'All caught up! No new deliveries waiting to be picked up.',
  },
  in_transit: {
    iconName: 'truck',
    title: 'Nothing in transit',
    description: 'No deliveries are currently on the way. Pick up an assigned delivery to get started.',
  },
  delivered: {
    iconName: 'party-popper',
    title: 'No completed deliveries',
    description: 'Completed deliveries will show up here as you finish your route.',
  },
};

const FILTERS: { key: DeliveryStatus | 'all'; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'assigned', label: 'Assigned' },
  { key: 'in_transit', label: 'In Transit' },
  { key: 'delivered', label: 'Delivered' },
];

export function DeliveriesScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<MainStackParamList>>();
  const insets = useSafeAreaInsets();
  useRealtimeDeliveries();


  const {
    isLoading,
    filter,
    setFilter,
    filteredDeliveries,
    fetchDeliveries,
    markAsDelivered,
    startDelivery,
    getDeliveryById,
    pendingCount,
    completedCount,
    totalCount,
    deliveries: allDeliveries,
  } = useDeliveryStore();

  const driver = useAuthStore((s) => s.driver);

  // FAB pulse animation
  const pulseAnim = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.04,
          duration: 1200,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1200,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );
    pulse.start();
    return () => pulse.stop();
  }, [pulseAnim]);

  const handleMarkDelivered = useCallback((deliveryId: string) => {
    const delivery = getDeliveryById(deliveryId);
    Alert.alert(
      'Confirm Delivery',
      `Mark ${delivery?.order_id ?? 'this delivery'} as delivered?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm',
          onPress: async () => {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            await markAsDelivered(deliveryId);
          },
        },
      ]
    );
  }, [markAsDelivered, getDeliveryById]);

  const handleStartDelivery = useCallback((deliveryId: string) => {
    const delivery = getDeliveryById(deliveryId);
    Alert.alert(
      'Start Delivery',
      `Start delivering ${delivery?.order_id ?? 'this order'}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Start',
          onPress: async () => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            await startDelivery(deliveryId);
          },
        },
      ]
    );
  }, [startDelivery]);

  const handleCardPress = useCallback((deliveryId: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    (navigation as any).navigate('DeliveryDetail', { deliveryId });
  }, [navigation]);

  const deliveries = filteredDeliveries();

  // Compute counts for each filter tab
  const getFilterCount = useCallback((key: DeliveryStatus | 'all'): number => {
    if (key === 'all') return allDeliveries.length;
    return allDeliveries.filter((d) => d.status === key).length;
  }, [allDeliveries]);

  const pending = pendingCount();
  const completed = completedCount();
  const total = totalCount();
  const progressRatio = total > 0 ? completed / total : 0;

  const renderHeader = () => (
    <View style={[styles.headerContainer, { paddingTop: Spacing.lg }]}>
      <View style={styles.greeting}>
        <View>
          <Text style={styles.greetingLabel}>{getGreeting()}</Text>
          <Text
            style={styles.greetingText}
            accessibilityRole="header"
          >
            {driver?.full_name || 'Driver'}
          </Text>
        </View>
        <TouchableOpacity
          onPress={() => navigation.navigate('Profile')}
          accessibilityRole="button"
          accessibilityLabel="View profile"
          accessibilityHint="Opens your driver profile"
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Avatar name={driver?.full_name || 'Driver'} size={44} />
        </TouchableOpacity>
      </View>

      {/* Stats */}
      <View style={styles.statsRow} accessibilityRole="summary">
        <View
          style={[styles.statCard, { backgroundColor: Colors.assignedBg }]}
          accessible
          accessibilityLabel={`${pending} pending deliveries`}
        >
          <Icon name="package" size={18} color={Colors.assigned} />
          <Text style={[styles.statNumber, { color: Colors.assigned }]}>{pending}</Text>
          <Text style={styles.statLabel}>Pending</Text>
        </View>
        <View
          style={[styles.statCard, { backgroundColor: Colors.deliveredBg }]}
          accessible
          accessibilityLabel={`${completed} delivered`}
        >
          <Icon name="check-circle" size={18} color={Colors.delivered} />
          <Text style={[styles.statNumber, { color: Colors.delivered }]}>{completed}</Text>
          <Text style={styles.statLabel}>Delivered</Text>
        </View>
        <View
          style={[styles.statCard, { backgroundColor: Colors.primaryBg }]}
          accessible
          accessibilityLabel={`${total} total deliveries`}
        >
          <Icon name="bar-chart" size={18} color={Colors.primary} />
          <Text style={[styles.statNumber, { color: Colors.primary }]}>{total}</Text>
          <Text style={styles.statLabel}>Total</Text>
        </View>
      </View>

      {/* Progress bar */}
      {total > 0 && (
        <View
          style={styles.progressContainer}
          accessible
          accessibilityLabel={`${completed} of ${total} delivered`}
        >
          <View style={styles.progressHeader}>
            <Text style={styles.progressText}>
              {completed} of {total} delivered
            </Text>
            <Text style={styles.progressPercent}>
              {Math.round(progressRatio * 100)}%
            </Text>
          </View>
          <View style={styles.progressTrack}>
            <View
              style={[
                styles.progressFill,
                { width: `${Math.round(progressRatio * 100)}%` },
              ]}
            />
          </View>
        </View>
      )}

      {/* Filter tabs — horizontal scroll for small screens */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterRow}
        accessibilityRole="tablist"
      >
        {FILTERS.map((f) => {
          const count = getFilterCount(f.key);
          const isActive = filter === f.key;
          return (
            <TouchableOpacity
              key={f.key}
              style={[styles.filterTab, isActive && styles.filterTabActive]}
              onPress={() => setFilter(f.key)}
              accessibilityRole="tab"
              accessibilityLabel={`Filter by ${f.label}, ${count} items`}
              accessibilityState={{ selected: isActive }}
            >
              <Text style={[styles.filterText, isActive && styles.filterTextActive]}>
                {f.label}
              </Text>
              <View style={[styles.filterCountBadge, isActive && styles.filterCountBadgeActive]}>
                <Text style={[styles.filterCountText, isActive && styles.filterCountTextActive]}>
                  {count}
                </Text>
              </View>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );

  if (isLoading && deliveries.length === 0) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        {renderHeader()}
        <View style={styles.list}>
          {[1, 2, 3].map((i) => (
            <DeliveryCardSkeleton key={i} />
          ))}
        </View>
      </SafeAreaView>
    );
  }

  // Ensure FAB sits above system navigation bar (3-button/gesture)
  // App.tsx already adds paddingBottom for system nav bar,
  // so FAB only needs a small offset from the content edge
  const fabBottomOffset = Spacing.md;

  const emptyConfig = FILTER_EMPTY_MESSAGES[filter] || FILTER_EMPTY_MESSAGES.all;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <FlatList
        data={deliveries}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={renderHeader}
        renderItem={({ item }) => (
          <View style={styles.cardWrapper}>
            <DeliveryCard
              delivery={item}
              onPress={() => handleCardPress(item.id)}
              onMarkDelivered={() => handleMarkDelivered(item.id)}
              onStartDelivery={() => handleStartDelivery(item.id)}
            />
          </View>
        )}
        ListEmptyComponent={
          <EmptyState
            illustration={<Icon name={emptyConfig.iconName} size={48} color={Colors.textTertiary} />}
            title={emptyConfig.title}
            description={emptyConfig.description}
          />
        }
        refreshControl={
          <RefreshControl
            refreshing={isLoading}
            onRefresh={fetchDeliveries}
            tintColor={Colors.primary}
            accessibilityLabel="Pull to refresh deliveries"
          />
        }
        contentContainerStyle={[
          styles.listContent,
          { paddingBottom: pending > 1 ? fabBottomOffset + 60 : Spacing.lg },
        ]}
        showsVerticalScrollIndicator={false}
      />

      {/* FAB - Optimise Route (wrapped in pointerEvents box-none so it intercepts touches on Android) */}
      {pending > 1 && (
        <View style={[styles.fabWrapper, { bottom: fabBottomOffset }]} pointerEvents="box-none">
          <Animated.View style={[styles.fabOuter, { transform: [{ scale: pulseAnim }] }]}>
            <TouchableOpacity
              style={styles.fab}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                navigation.navigate('OptimisedRoute');
              }}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel="Optimise delivery route"
              accessibilityHint="Opens the route optimisation screen"
            >
              <Icon name="map" size={18} color={Colors.white} />
              <Text style={styles.fabText}>Optimise Route</Text>
            </TouchableOpacity>
          </Animated.View>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  headerContainer: {
    paddingBottom: Spacing.md,
  },
  greeting: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.xl,
  },
  greetingLabel: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    fontWeight: FontWeight.medium,
    marginBottom: 2,
  },
  greetingText: {
    fontSize: FontSize.xl,
    fontWeight: FontWeight.bold,
    color: Colors.text,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadows.md,
  },
  avatarText: {
    color: Colors.white,
    fontSize: FontSize.lg,
    fontWeight: FontWeight.bold,
  },
  statsRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  statCard: {
    flex: 1,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.sm,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
  },
  statNumber: {
    fontSize: FontSize.xxl,
    fontWeight: FontWeight.bold,
  },
  statLabel: {
    fontSize: FontSize.xs,
    color: Colors.textSecondary,
    marginTop: 2,
    fontWeight: FontWeight.medium,
  },
  progressContainer: {
    marginBottom: Spacing.lg,
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  progressText: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    fontWeight: FontWeight.medium,
  },
  progressPercent: {
    fontSize: FontSize.sm,
    color: Colors.delivered,
    fontWeight: FontWeight.bold,
  },
  progressTrack: {
    height: 8,
    backgroundColor: Colors.borderLight,
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: Colors.delivered,
    borderRadius: 4,
    minWidth: 4,
  },
  filterRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  filterTab: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: Spacing.xs,
  },
  filterTabActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  filterText: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.medium,
    color: Colors.textSecondary,
  },
  filterTextActive: {
    color: Colors.white,
  },
  filterCountBadge: {
    backgroundColor: Colors.borderLight,
    borderRadius: BorderRadius.full,
    minWidth: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 5,
  },
  filterCountBadgeActive: {
    backgroundColor: 'rgba(255,255,255,0.25)',
  },
  filterCountText: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.bold,
    color: Colors.textSecondary,
  },
  filterCountTextActive: {
    color: Colors.white,
  },
  list: {
    paddingHorizontal: Spacing.lg,
  },
  listContent: {
    paddingHorizontal: Spacing.lg,
  },
  cardWrapper: {},
  fabWrapper: {
    position: 'absolute',
    left: 0,
    right: 0,
    zIndex: 999,
    elevation: 20,
    paddingTop: Spacing.xl,
    paddingBottom: Spacing.sm,
    backgroundColor: Colors.background,
  },
  fabOuter: {
    marginHorizontal: Spacing.lg,
  },
  fab: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primary,
    paddingVertical: Spacing.lg,
    borderRadius: BorderRadius.lg,
    gap: Spacing.sm,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 8,
  },
  fabText: {
    color: Colors.white,
    fontSize: FontSize.lg,
    fontWeight: FontWeight.bold,
  },
});
