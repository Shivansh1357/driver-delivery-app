import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { type Delivery } from '../../../lib/types/database';
import { StatusBadge } from '../../deliveries/components/StatusBadge';
import { formatDuration } from '../services/routeOptimizer';
import { Colors, FontSize, FontWeight, Spacing, BorderRadius, Shadows } from '../../../lib/constants';

interface StopCardProps {
  delivery: Delivery;
  index: number;
  eta: number; // seconds
  onMarkDelivered: () => void;
  isFirst?: boolean;
}

export function StopCard({ delivery, index, eta, onMarkDelivered, isFirst }: StopCardProps) {
  const canDeliver = delivery.status !== 'delivered' && delivery.status !== 'failed';

  return (
    <View style={styles.container}>
      {/* Timeline */}
      <View style={styles.timeline}>
        <View style={[styles.dot, isFirst && styles.dotFirst]} >
          <Text style={styles.dotText}>{index + 1}</Text>
        </View>
        <View style={styles.line} />
      </View>

      {/* Content */}
      <View style={styles.content}>
        <View style={styles.header}>
          <Text style={styles.name}>{delivery.customer_name}</Text>
          <StatusBadge status={delivery.status} />
        </View>

        <Text style={styles.address} numberOfLines={2}>
          📍 {delivery.address}
        </Text>

        <View style={styles.metaRow}>
          <Text style={styles.eta}>🕐 ETA: {formatDuration(eta)}</Text>
          <Text style={styles.orderId}>{delivery.order_id}</Text>
        </View>

        {delivery.notes && (
          <Text style={styles.notes} numberOfLines={1}>
            📝 {delivery.notes}
          </Text>
        )}

        {canDeliver && (
          <TouchableOpacity
            style={styles.deliverButton}
            onPress={onMarkDelivered}
            activeOpacity={0.7}
          >
            <Text style={styles.deliverText}>✓ Mark Delivered</Text>
          </TouchableOpacity>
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
    width: 40,
  },
  dot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotFirst: {
    backgroundColor: Colors.inTransit,
  },
  dotText: {
    color: Colors.white,
    fontSize: FontSize.xs,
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
  },
  address: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    marginBottom: Spacing.xs,
    lineHeight: 20,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.xs,
  },
  eta: {
    fontSize: FontSize.sm,
    color: Colors.primary,
    fontWeight: FontWeight.medium,
  },
  orderId: {
    fontSize: FontSize.xs,
    color: Colors.textTertiary,
    fontWeight: FontWeight.medium,
  },
  notes: {
    fontSize: FontSize.xs,
    color: Colors.textTertiary,
    fontStyle: 'italic',
    marginBottom: Spacing.xs,
  },
  deliverButton: {
    marginTop: Spacing.sm,
    paddingVertical: Spacing.sm,
    backgroundColor: Colors.deliveredBg,
    borderRadius: BorderRadius.sm,
    alignItems: 'center',
  },
  deliverText: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
    color: Colors.delivered,
  },
});
