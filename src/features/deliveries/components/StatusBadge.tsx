import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { type DeliveryStatus } from '../../../lib/types/database';
import { STATUS_CONFIG, FontSize, FontWeight, Spacing, BorderRadius } from '../../../lib/constants';

interface StatusBadgeProps {
  status: DeliveryStatus;
  size?: 'sm' | 'md' | 'large';
}

export function StatusBadge({ status, size = 'sm' }: StatusBadgeProps) {
  const config = STATUS_CONFIG[status];

  return (
    <View
      style={[
        styles.badge,
        { backgroundColor: config.bg, borderColor: config.color },
        size === 'md' && styles.badgeMd,
        size === 'large' && styles.badgeLg,
      ]}
      accessible
      accessibilityRole="text"
      accessibilityLabel={`Status: ${config.label}`}
    >
      <View style={[styles.dot, { backgroundColor: config.color }]} importantForAccessibility="no" />
      <Text style={[styles.text, { color: config.color }, size === 'md' && styles.textMd, size === 'large' && styles.textLg]}>
        {config.label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
    paddingHorizontal: Spacing.sm + 2,
    borderRadius: BorderRadius.full,
    alignSelf: 'flex-start',
    borderWidth: 1,
  },
  badgeMd: {
    paddingVertical: 6,
    paddingHorizontal: Spacing.md,
  },
  badgeLg: {
    paddingVertical: 8,
    paddingHorizontal: Spacing.lg,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    marginRight: Spacing.xs + 1,
  },
  text: {
    fontSize: FontSize.xs + 1,
    fontWeight: FontWeight.semibold,
  },
  textMd: {
    fontSize: FontSize.sm,
  },
  textLg: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.bold,
  },
});
