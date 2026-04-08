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
      {/* Left accent border */}
      <View style={styles.accentBar} />
      <View style={styles.content}>
        <View style={styles.header}>
          <Animated.View style={[styles.skeleton, styles.orderId, { opacity }]} />
          <Animated.View style={[styles.skeleton, styles.badge, { opacity }]} />
        </View>
        <Animated.View style={[styles.skeleton, styles.name, { opacity }]} />
        <Animated.View style={[styles.skeleton, styles.phone, { opacity }]} />
        <Animated.View style={[styles.skeleton, styles.address, { opacity }]} />
        <Animated.View style={[styles.skeleton, styles.addressShort, { opacity }]} />
        <Animated.View style={[styles.skeleton, styles.button, { opacity }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    marginBottom: Spacing.md,
    flexDirection: 'row',
    overflow: 'hidden',
    ...Shadows.sm,
  },
  accentBar: {
    width: 4,
    backgroundColor: Colors.border,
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
    width: 70,
    height: 24,
    borderRadius: BorderRadius.full,
  },
  name: {
    width: 160,
    height: 18,
    marginBottom: Spacing.sm,
  },
  phone: {
    width: 110,
    height: 14,
    marginBottom: Spacing.md,
  },
  address: {
    width: '90%',
    height: 14,
    marginBottom: Spacing.xs,
  },
  addressShort: {
    width: '60%',
    height: 14,
    marginBottom: Spacing.md,
  },
  button: {
    width: '100%',
    height: 42,
    borderRadius: BorderRadius.md,
  },
});
