import React, { useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Linking,
  Platform,
} from 'react-native';
import { type Delivery } from '../../../lib/types/database';
import { Icon } from '../../../components/ui/Icon';
import { StatusBadge } from '../../deliveries/components/StatusBadge';
import { formatDuration } from '../services/routeOptimizer';
import {
  Colors,
  FontSize,
  FontWeight,
  Spacing,
  BorderRadius,
  Shadows,
} from '../../../lib/constants';
import * as Haptics from 'expo-haptics';

interface StopCardProps {
  delivery: Delivery;
  index: number;
  eta: number; // seconds
  onMarkDelivered: () => void;
  onStartDelivery?: () => void;
  isFirst?: boolean;
}

function formatEtaAsClockTime(etaSeconds: number): string {
  const now = new Date();
  const arrival = new Date(now.getTime() + etaSeconds * 1000);
  const hours = arrival.getHours();
  const minutes = arrival.getMinutes();
  const ampm = hours >= 12 ? 'PM' : 'AM';
  const displayHour = hours % 12 || 12;
  const displayMin = minutes < 10 ? `0${minutes}` : minutes;
  return `~${displayHour}:${displayMin} ${ampm}`;
}

export function StopCard({
  delivery,
  index,
  eta,
  onMarkDelivered,
  onStartDelivery,
  isFirst,
}: StopCardProps) {
  const isAssigned = delivery.status === 'assigned' || delivery.status === 'pending';
  const isInTransit = delivery.status === 'in_transit';
  const canDeliver = delivery.status !== 'delivered' && delivery.status !== 'failed';

  const handleNavigate = useCallback(() => {
    const encodedAddress = encodeURIComponent(delivery.address);
    if (Platform.OS === 'ios') {
      Linking.openURL(
        `maps://app?daddr=${delivery.latitude},${delivery.longitude}&q=${encodedAddress}`
      );
    } else {
      Linking.openURL(
        `google.navigation:q=${delivery.latitude},${delivery.longitude}`
      );
    }
  }, [delivery.latitude, delivery.longitude, delivery.address]);

  const handleCall = useCallback(() => {
    if (delivery.customer_phone) {
      Linking.openURL(`tel:${delivery.customer_phone}`);
    }
  }, [delivery.customer_phone]);

  const handleMarkDelivered = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    Alert.alert(
      'Confirm Delivery',
      `Mark ${delivery.order_id} for ${delivery.customer_name} as delivered?\n\nThis action cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm Delivered',
          style: 'default',
          onPress: () => {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            onMarkDelivered();
          },
        },
      ]
    );
  }, [delivery.order_id, delivery.customer_name, onMarkDelivered]);

  const handleStartDelivery = useCallback(() => {
    if (onStartDelivery) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      onStartDelivery();
    }
  }, [onStartDelivery]);

  return (
    <View
      style={styles.container}
      accessible
      accessibilityLabel={`Stop ${index + 1}, ${delivery.customer_name}, ${delivery.address}, Arriving ${formatEtaAsClockTime(eta)}`}
    >
      {/* Timeline */}
      <View style={styles.timeline} importantForAccessibility="no">
        <View style={[styles.dot, isFirst && styles.dotFirst]}>
          <Text style={styles.dotText}>{index + 1}</Text>
        </View>
        <View style={styles.line} />
      </View>

      {/* Content */}
      <View style={[styles.content, isFirst && styles.contentFirst]}>
        {isFirst && (
          <View style={styles.nextStopBadge}>
            <Icon name="navigation" size={10} color={Colors.white} />
            <Text style={styles.nextStopText}>NEXT STOP</Text>
          </View>
        )}

        <View style={styles.header}>
          <Text style={styles.name} numberOfLines={1}>
            {delivery.customer_name}
          </Text>
          <StatusBadge status={delivery.status} />
        </View>

        <View style={styles.addressRow}>
          <Icon name="map-pin" size={14} color={Colors.textSecondary} />
          <Text style={styles.address} numberOfLines={2}>
            {delivery.address}
          </Text>
        </View>

        <View style={styles.metaRow}>
          <View style={styles.etaContainer}>
            <Text style={styles.etaClock}>
              Arriving {formatEtaAsClockTime(eta)}
            </Text>
            <Text style={styles.etaDuration}>({formatDuration(eta)})</Text>
          </View>
          <Text style={styles.orderId}>{delivery.order_id}</Text>
        </View>

        {delivery.notes && (
          <View style={styles.notesRow}>
            <Icon name="file-text" size={12} color={Colors.textTertiary} />
            <Text style={styles.notesText} numberOfLines={1}>
              {delivery.notes}
            </Text>
          </View>
        )}

        {/* Action buttons row */}
        <View style={styles.actionRow}>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={handleNavigate}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel={`Navigate to ${delivery.address}`}
          >
            <Icon name="compass" size={14} color={Colors.textSecondary} />
            <Text style={styles.actionButtonText}>Navigate</Text>
          </TouchableOpacity>

          {delivery.customer_phone ? (
            <TouchableOpacity
              style={styles.actionButton}
              onPress={handleCall}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel={`Call ${delivery.customer_name}`}
            >
              <Icon name="phone" size={14} color={Colors.textSecondary} />
              <Text style={styles.actionButtonText}>Call</Text>
            </TouchableOpacity>
          ) : null}
        </View>

        {/* Status-aware action buttons */}
        {canDeliver && (
          <View style={styles.deliveryActions}>
            {isAssigned && onStartDelivery && (
              <TouchableOpacity
                style={styles.startButton}
                onPress={handleStartDelivery}
                activeOpacity={0.7}
                accessibilityRole="button"
                accessibilityLabel={`Start delivery for ${delivery.order_id}`}
              >
                <Icon name="truck" size={16} color={Colors.white} />
                <Text style={styles.deliverText}>Start Delivery</Text>
              </TouchableOpacity>
            )}

            {isInTransit && (
              <TouchableOpacity
                style={styles.deliverButton}
                onPress={handleMarkDelivered}
                activeOpacity={0.7}
                accessibilityRole="button"
                accessibilityLabel={`Mark ${delivery.order_id} as delivered`}
              >
                <Icon name="check" size={16} color={Colors.white} strokeWidth={3} />
                <Text style={styles.deliverText}>Mark Delivered</Text>
              </TouchableOpacity>
            )}

            {isAssigned && (
              <TouchableOpacity
                style={styles.quickDeliverButton}
                onPress={handleMarkDelivered}
                activeOpacity={0.7}
                accessibilityRole="button"
                accessibilityLabel={`Quick mark ${delivery.order_id} as delivered`}
              >
                <Icon name="check" size={14} color={Colors.delivered} strokeWidth={2} />
                <Text style={styles.quickDeliverText}>Quick Deliver</Text>
              </TouchableOpacity>
            )}
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    paddingRight: Spacing.lg,
  },
  timeline: {
    alignItems: 'center',
    width: 48,
  },
  dot: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2.5,
    borderColor: Colors.white,
    ...Shadows.sm,
  },
  dotFirst: {
    backgroundColor: Colors.inTransit,
    borderWidth: 3,
    borderColor: Colors.white,
    ...Shadows.md,
  },
  dotText: {
    color: Colors.white,
    fontSize: FontSize.sm,
    fontWeight: FontWeight.bold,
  },
  line: {
    flex: 1,
    width: 2,
    backgroundColor: Colors.border,
    marginVertical: 4,
  },
  content: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    marginBottom: Spacing.md,
    marginLeft: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    ...Shadows.sm,
  },
  contentFirst: {
    borderColor: Colors.inTransit,
    borderWidth: 1.5,
  },
  nextStopBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 4,
    backgroundColor: Colors.inTransit,
    paddingVertical: 3,
    paddingHorizontal: Spacing.sm,
    borderRadius: BorderRadius.full,
    marginBottom: Spacing.sm,
  },
  nextStopText: {
    fontSize: 9,
    fontWeight: FontWeight.bold,
    color: Colors.white,
    letterSpacing: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.xs,
  },
  name: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.semibold,
    color: Colors.text,
    flex: 1,
    marginRight: Spacing.sm,
  },
  addressRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 4,
    marginBottom: Spacing.xs,
  },
  address: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    lineHeight: 20,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.xs,
  },
  etaContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  etaClock: {
    fontSize: FontSize.sm,
    color: Colors.primary,
    fontWeight: FontWeight.semibold,
  },
  etaDuration: {
    fontSize: FontSize.xs,
    color: Colors.textTertiary,
    fontWeight: FontWeight.regular,
  },
  orderId: {
    fontSize: FontSize.xs,
    color: Colors.textTertiary,
    fontWeight: FontWeight.medium,
  },
  notesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: Spacing.xs,
  },
  notesText: {
    fontSize: FontSize.xs,
    color: Colors.textTertiary,
    fontStyle: 'italic',
  },
  actionRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginTop: Spacing.sm,
    marginBottom: Spacing.xs,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: Spacing.xs,
    paddingHorizontal: Spacing.md,
    backgroundColor: Colors.background,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  actionButtonText: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.medium,
    color: Colors.textSecondary,
  },
  deliveryActions: {
    marginTop: Spacing.sm,
    gap: Spacing.sm,
  },
  startButton: {
    paddingVertical: Spacing.md,
    backgroundColor: Colors.inTransit,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
    ...Shadows.sm,
  },
  deliverButton: {
    paddingVertical: Spacing.md,
    backgroundColor: Colors.delivered,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
    ...Shadows.sm,
  },
  quickDeliverButton: {
    paddingVertical: Spacing.sm,
    backgroundColor: Colors.deliveredBg,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: Colors.delivered,
  },
  deliverText: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.bold,
    color: Colors.white,
  },
  quickDeliverText: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
    color: Colors.delivered,
  },
});
