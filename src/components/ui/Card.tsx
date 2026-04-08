import React, { useRef, useCallback } from 'react';
import { View, TouchableOpacity, StyleSheet, Animated, type ViewStyle } from 'react-native';
import { Colors, BorderRadius, Spacing, Shadows, Animation } from '../../lib/constants';

interface CardProps {
  children: React.ReactNode;
  onPress?: () => void;
  variant?: 'default' | 'elevated' | 'outlined';
  style?: ViewStyle;
  noPadding?: boolean;
  accessibilityLabel?: string;
}

export function Card({
  children,
  onPress,
  variant = 'default',
  style,
  noPadding,
  accessibilityLabel,
}: CardProps) {
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handlePressIn = useCallback(() => {
    Animated.timing(scaleAnim, {
      toValue: 0.98,
      duration: Animation.fast,
      useNativeDriver: true,
    }).start();
  }, [scaleAnim]);

  const handlePressOut = useCallback(() => {
    Animated.timing(scaleAnim, {
      toValue: 1,
      duration: Animation.fast,
      useNativeDriver: true,
    }).start();
  }, [scaleAnim]);

  const variantStyle = variantStyles[variant];

  const content = (
    <View style={[styles.card, variantStyle, noPadding ? undefined : styles.padding, style]}>
      {children}
    </View>
  );

  if (onPress) {
    return (
      <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
        <TouchableOpacity
          onPress={onPress}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          activeOpacity={0.9}
          accessibilityRole="button"
          accessibilityLabel={accessibilityLabel}
        >
          {content}
        </TouchableOpacity>
      </Animated.View>
    );
  }

  return (
    <View accessible accessibilityLabel={accessibilityLabel}>
      {content}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
  },
  padding: {
    padding: Spacing.lg,
  },
});

const variantStyles = StyleSheet.create({
  default: {
    borderWidth: 1,
    borderColor: Colors.borderLight,
    ...Shadows.sm,
  },
  elevated: {
    ...Shadows.xl,
  },
  outlined: {
    borderWidth: 1.5,
    borderColor: Colors.border,
  },
});
