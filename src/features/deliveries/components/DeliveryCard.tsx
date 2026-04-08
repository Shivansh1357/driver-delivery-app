import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Card } from '../../../components/ui/Card';
import { StatusBadge } from './StatusBadge';
import { type Delivery } from '../../../lib/types/database';
import { Colors, FontSize, FontWeight, Spacing } from '../../../lib/constants';

interface DeliveryCardProps {
  delivery: Delivery;
  onPress?: () => void;
  onMarkDelivered?: () => void;
}

export function DeliveryCard({ delivery, onPress, onMarkDelivered }: DeliveryCardProps) {
  const canMarkDelivered = delivery.status === 'assigned' || delivery.status === 'in_transit';

  return (
    <Card onPress={onPress} style={styles.card}>
      <View style={styles.header}>
        <Text style={styles.orderId}>{delivery.order_id}</Text>
        <StatusBadge status={delivery.status} />
      </View>

      <View style={styles.customerRow}>
        <Text style={styles.customerName}>{delivery.customer_name}</Text>
        {delivery.customer_phone && (
          <Text style={styles.customerPhone}>{delivery.customer_phone}</Text>
        )}
      </View>

      <View style={styles.addressRow}>
        <Text style={styles.addressIcon}>📍</Text>
        <Text style={styles.address} numberOfLines={2}>
          {delivery.address}
        </Text>
      </View>

      {delivery.notes && (
        <View style={styles.notesRow}>
          <Text style={styles.notesIcon}>📝</Text>
          <Text style={styles.notes} numberOfLines={1}>
            {delivery.notes}
          </Text>
        </View>
      )}

      {canMarkDelivered && onMarkDelivered && (
        <TouchableOpacity
          style={styles.deliverButton}
          onPress={onMarkDelivered}
          activeOpacity={0.7}
        >
          <Text style={styles.deliverButtonText}>✓ Mark Delivered</Text>
        </TouchableOpacity>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    marginBottom: Spacing.md,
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
  },
  customerPhone: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
  },
  addressRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: Spacing.xs,
  },
  addressIcon: {
    fontSize: 14,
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
    fontSize: 12,
    marginRight: Spacing.xs,
  },
  notes: {
    flex: 1,
    fontSize: FontSize.xs,
    color: Colors.textTertiary,
    fontStyle: 'italic',
  },
  deliverButton: {
    marginTop: Spacing.md,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    backgroundColor: Colors.deliveredBg,
    borderRadius: 8,
    alignItems: 'center',
  },
  deliverButtonText: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
    color: Colors.delivered,
  },
});
