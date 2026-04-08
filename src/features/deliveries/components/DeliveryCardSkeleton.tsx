import React, { useEffect, useRef } from 'react';
import { View, Animated, StyleSheet } from 'react-native';
import { Colors, BorderRadius, Spacing, Shadows } from '../../../lib/constants';

export function DeliveryCardSkeleton() {
  const opacity = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0.3,
          duration: 800,
          useNativeDriver: true,
        }),
      ])
    );
    animation.start();
    return () => animation.stop();
  }, [opacity]);

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Animated.View style={[styles.skeleton, styles.orderId, { opacity }]} />
        <Animated.View style={[styles.skeleton, styles.badge, { opacity }]} />
      </View>
      <Animated.View style={[styles.skeleton, styles.name, { opacity }]} />
      <Animated.View style={[styles.skeleton, styles.address, { opacity }]} />
      <Animated.View style={[styles.skeleton, styles.addressShort, { opacity }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
    ...Shadows.sm,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: Spacing.md,
  },
  skeleton: {
    backgroundColor: Colors.border,
    borderRadius: BorderRadius.sm,
  },
  orderId: {
    width: 80,
    height: 14,
  },
  badge: {
    width: 60,
    height: 22,
    borderRadius: BorderRadius.full,
  },
  name: {
    width: 160,
    height: 18,
    marginBottom: Spacing.sm,
  },
  address: {
    width: '90%',
    height: 14,
    marginBottom: Spacing.xs,
  },
  addressShort: {
    width: '60%',
    height: 14,
  },
});
