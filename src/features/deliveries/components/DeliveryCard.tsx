import React, { useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Pressable,
  Animated,
  Linking,
  Platform,
} from 'react-native';
import { StatusBadge } from './StatusBadge';
import { Icon } from '../../../components/ui/Icon';
import { type Delivery, type DeliveryStatus } from '../../../lib/types/database';
import { Colors, FontSize, FontWeight, Spacing, BorderRadius, Shadows, STATUS_CONFIG } from '../../../lib/constants';

interface DeliveryCardProps {
  delivery: Delivery;
  onPress?: () => void;
  onMarkDelivered?: () => void;
  onStartDelivery?: () => void;
}

const STATUS_ACCENT_COLOR: Record<DeliveryStatus, string> = {
  pending: Colors.pending,
  assigned: Colors.assigned,
  in_transit: Colors.inTransit,
  delivered: Colors.delivered,
  failed: Colors.failed,
};

function openPhone(phone: string) {
  Linking.openURL(`tel:${phone.replace(/\s+/g, '')}`);
}

function openMaps(address: string) {
  const encoded = encodeURIComponent(address);
  const url = Platform.select({
    ios: `maps:0,0?q=${encoded}`,
    android: `geo:0,0?q=${encoded}`,
    default: `https://maps.google.com/?q=${encoded}`,
  });
  if (url) Linking.openURL(url);
}

export function DeliveryCard({ delivery, onPress, onMarkDelivered, onStartDelivery }: DeliveryCardProps) {
  const canMarkDelivered = delivery.status === 'in_transit';
  const canStartDelivery = delivery.status === 'assigned' || delivery.status === 'pending';
  const accentColor = STATUS_ACCENT_COLOR[delivery.status] || Colors.assigned;
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.97,
      useNativeDriver: true,
      speed: 50,
      bounciness: 4,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      useNativeDriver: true,
      speed: 50,
      bounciness: 4,
    }).start();
  };

  return (
    <Animated.View style={[styles.cardOuter, { transform: [{ scale: scaleAnim }] }]}>
      <Pressable
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        onPress={onPress}
        accessibilityLabel={`Delivery ${delivery.order_id} for ${delivery.customer_name}, status ${delivery.status.replace('_', ' ')}, ${delivery.address}`}
      >
        <View style={styles.card}>
          {/* Left colored accent bar */}
          <View style={[styles.accentBar, { backgroundColor: accentColor }]} />

          <View style={styles.content}>
            {/* Tappable header area — navigates to detail */}
            <View style={styles.header}>
              <Text style={styles.orderId} accessibilityRole="text">{delivery.order_id}</Text>
              <StatusBadge status={delivery.status} />
            </View>

            <View style={styles.customerRow}>
              <Text style={styles.customerName}>{delivery.customer_name}</Text>
              {delivery.customer_phone && (
                <TouchableOpacity
                  onPress={(e) => { e.stopPropagation(); openPhone(delivery.customer_phone!); }}
                  hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                  accessibilityRole="button"
                  accessibilityLabel={`Call ${delivery.customer_name} at ${delivery.customer_phone}`}
                  accessibilityHint="Opens phone dialer"
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                    <Icon name="phone" size={14} color={Colors.primary} />
                    <Text style={styles.customerPhone}>{delivery.customer_phone}</Text>
                  </View>
                </TouchableOpacity>
              )}
            </View>

            <TouchableOpacity
              style={styles.addressRow}
              onPress={() => openMaps(delivery.address)}
              activeOpacity={0.6}
              accessibilityRole="button"
              accessibilityLabel={`Open address in maps: ${delivery.address}`}
              accessibilityHint="Opens this address in your maps app"
            >
              <View style={styles.addressIcon} importantForAccessibility="no"><Icon name="map-pin" size={14} color={Colors.textSecondary} /></View>
              <Text style={styles.address} numberOfLines={2}>
                {delivery.address}
              </Text>
              <View importantForAccessibility="no"><Icon name="chevron-right" size={18} color={Colors.textTertiary} /></View>
            </TouchableOpacity>

            {delivery.notes && (
              <View style={styles.notesRow}>
                <View style={styles.notesIcon} importantForAccessibility="no"><Icon name="file-text" size={12} color={Colors.textTertiary} /></View>
                <Text style={styles.notes} numberOfLines={1} accessibilityLabel={`Note: ${delivery.notes}`}>
                  {delivery.notes}
                </Text>
              </View>
            )}

            {/* Action buttons row */}
            <View style={styles.actionRow}>
              {canStartDelivery && onStartDelivery && (
                <TouchableOpacity
                  style={[styles.actionButton, { backgroundColor: Colors.inTransit, shadowColor: Colors.inTransit }]}
                  onPress={onStartDelivery}
                  activeOpacity={0.8}
                  accessibilityRole="button"
                  accessibilityLabel={`Start delivery for ${delivery.order_id}`}
                >
                  <Icon name="truck" size={15} color={Colors.white} />
                  <Text style={styles.actionButtonText}>Start Delivery</Text>
                </TouchableOpacity>
              )}

              {canMarkDelivered && onMarkDelivered && (
                <TouchableOpacity
                  style={[styles.actionButton, { backgroundColor: Colors.delivered, shadowColor: Colors.delivered }]}
                  onPress={onMarkDelivered}
                  activeOpacity={0.8}
                  accessibilityRole="button"
                  accessibilityLabel={`Mark ${delivery.order_id} as delivered`}
                >
                  <Icon name="check" size={15} color={Colors.white} strokeWidth={3} />
                  <Text style={styles.actionButtonText}>Mark Delivered</Text>
                </TouchableOpacity>
              )}

              {/* View Details link — always visible */}
              {onPress && (
                <TouchableOpacity
                  style={styles.detailsLink}
                  onPress={onPress}
                  activeOpacity={0.6}
                  accessibilityRole="button"
                  accessibilityLabel={`View details for ${delivery.order_id}`}
                >
                  <Text style={styles.detailsLinkText}>Details</Text>
                  <Icon name="chevron-right" size={14} color={Colors.primary} />
                </TouchableOpacity>
              )}
            </View>
          </View>
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  cardOuter: {
    marginBottom: Spacing.md,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    flexDirection: 'row',
    overflow: 'hidden',
    ...Shadows.md,
  },
  accentBar: {
    width: 4,
    borderTopLeftRadius: BorderRadius.lg,
    borderBottomLeftRadius: BorderRadius.lg,
  },
  content: {
    flex: 1,
    padding: Spacing.lg,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  orderId: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.bold,
    color: Colors.primary,
    letterSpacing: 0.5,
  },
  customerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.sm,
  },
  customerName: {
    fontSize: FontSize.lg,
    fontWeight: FontWeight.semibold,
    color: Colors.text,
    flex: 1,
  },
  customerPhone: {
    fontSize: FontSize.sm,
    color: Colors.primary,
    fontWeight: FontWeight.medium,
  },
  addressRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: Spacing.xs,
    backgroundColor: Colors.background,
    padding: Spacing.sm,
    borderRadius: BorderRadius.sm,
  },
  addressIcon: {
    marginRight: Spacing.xs,
    marginTop: 1,
  },
  address: {
    flex: 1,
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    lineHeight: 20,
  },
  notesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: Spacing.xs,
  },
  notesIcon: {
    marginRight: Spacing.xs,
  },
  notes: {
    flex: 1,
    fontSize: FontSize.xs,
    color: Colors.textTertiary,
    fontStyle: 'italic',
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: Spacing.md,
    gap: Spacing.sm,
  },
  actionButton: {
    flex: 1,
    paddingVertical: Spacing.sm + 2,
    paddingHorizontal: Spacing.md,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: Spacing.xs,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 4,
  },
  actionButtonText: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.bold,
    color: Colors.white,
    letterSpacing: 0.3,
  },
  detailsLink: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.sm,
    gap: 2,
  },
  detailsLinkText: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
    color: Colors.primary,
  },
});
