import React, { useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  RefreshControl,
  TouchableOpacity,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { DeliveryCard } from '../components/DeliveryCard';
import { DeliveryCardSkeleton } from '../components/DeliveryCardSkeleton';
import { EmptyState } from '../../../components/ui/EmptyState';
import { useRealtimeDeliveries } from '../hooks/useRealtimeDeliveries';
import { useDeliveryStore } from '../../../stores/deliveryStore';
import { useAuthStore } from '../../../stores/authStore';
import { Colors, FontSize, FontWeight, Spacing, BorderRadius } from '../../../lib/constants';
import type { DeliveryStatus } from '../../../lib/types/database';
import * as Haptics from 'expo-haptics';

type MainStackParamList = {
  Deliveries: undefined;
  OptimisedRoute: undefined;
  Profile: undefined;
};

const FILTERS: { key: DeliveryStatus | 'all'; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'assigned', label: 'Assigned' },
  { key: 'in_transit', label: 'In Transit' },
  { key: 'delivered', label: 'Delivered' },
];

export function DeliveriesScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<MainStackParamList>>();
  useRealtimeDeliveries();

  const {
    isLoading,
    filter,
    setFilter,
    filteredDeliveries,
    fetchDeliveries,
    markAsDelivered,
    pendingCount,
    completedCount,
    totalCount,
  } = useDeliveryStore();

  const driver = useAuthStore((s) => s.driver);

  const handleMarkDelivered = useCallback(async (deliveryId: string) => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    await markAsDelivered(deliveryId);
  }, [markAsDelivered]);

  const deliveries = filteredDeliveries();

  const renderHeader = () => (
    <View style={styles.headerContainer}>
      <View style={styles.greeting}>
        <Text style={styles.greetingText}>
          Hello, {driver?.full_name || 'Driver'} 👋
        </Text>
        <TouchableOpacity onPress={() => navigation.navigate('Profile')}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {(driver?.full_name || 'D')[0].toUpperCase()}
            </Text>
          </View>
        </TouchableOpacity>
      </View>

      {/* Stats */}
      <View style={styles.statsRow}>
        <View style={[styles.statCard, { backgroundColor: Colors.assignedBg }]}>
          <Text style={[styles.statNumber, { color: Colors.assigned }]}>{pendingCount()}</Text>
          <Text style={styles.statLabel}>Pending</Text>
        </View>
        <View style={[styles.statCard, { backgroundColor: Colors.deliveredBg }]}>
          <Text style={[styles.statNumber, { color: Colors.delivered }]}>{completedCount()}</Text>
          <Text style={styles.statLabel}>Delivered</Text>
        </View>
        <View style={[styles.statCard, { backgroundColor: Colors.primaryBg }]}>
          <Text style={[styles.statNumber, { color: Colors.primary }]}>{totalCount()}</Text>
          <Text style={styles.statLabel}>Total</Text>
        </View>
      </View>

      {/* Filter tabs */}
      <View style={styles.filterRow}>
        {FILTERS.map((f) => (
          <TouchableOpacity
            key={f.key}
            style={[styles.filterTab, filter === f.key && styles.filterTabActive]}
            onPress={() => setFilter(f.key)}
          >
            <Text
              style={[styles.filterText, filter === f.key && styles.filterTextActive]}
            >
              {f.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );

  if (isLoading && deliveries.length === 0) {
    return (
      <View style={styles.container}>
        {renderHeader()}
        <View style={styles.list}>
          {[1, 2, 3].map((i) => (
            <DeliveryCardSkeleton key={i} />
          ))}
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={deliveries}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={renderHeader}
        renderItem={({ item }) => (
          <View style={styles.cardWrapper}>
            <DeliveryCard
              delivery={item}
              onMarkDelivered={() => handleMarkDelivered(item.id)}
            />
          </View>
        )}
        ListEmptyComponent={
          <EmptyState
            icon="📭"
            title="No deliveries"
            description={
              filter === 'all'
                ? "You don't have any deliveries yet"
                : `No ${filter.replace('_', ' ')} deliveries`
            }
          />
        }
        refreshControl={
          <RefreshControl
            refreshing={isLoading}
            onRefresh={fetchDeliveries}
            tintColor={Colors.primary}
          />
        }
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
      />

      {/* FAB - Optimise Route */}
      {pendingCount() > 1 && (
        <TouchableOpacity
          style={styles.fab}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            navigation.navigate('OptimisedRoute');
          }}
          activeOpacity={0.8}
        >
          <Text style={styles.fabIcon}>🗺️</Text>
          <Text style={styles.fabText}>Optimise Route</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  headerContainer: {
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.md,
  },
  greeting: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.xl,
  },
  greetingText: {
    fontSize: FontSize.xl,
    fontWeight: FontWeight.bold,
    color: Colors.text,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: Colors.white,
    fontSize: FontSize.lg,
    fontWeight: FontWeight.bold,
  },
  statsRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginBottom: Spacing.xl,
  },
  statCard: {
    flex: 1,
    padding: Spacing.md,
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
  },
  filterRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  filterTab: {
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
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
  list: {
    paddingHorizontal: Spacing.lg,
  },
  listContent: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: 100,
  },
  cardWrapper: {},
  fab: {
    position: 'absolute',
    bottom: Spacing.xxl,
    right: Spacing.lg,
    left: Spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primary,
    paddingVertical: Spacing.lg,
    borderRadius: BorderRadius.lg,
    gap: Spacing.sm,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  fabIcon: {
    fontSize: 18,
  },
  fabText: {
    color: Colors.white,
    fontSize: FontSize.lg,
    fontWeight: FontWeight.bold,
  },
});
