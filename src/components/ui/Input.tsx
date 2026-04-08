import React, { useState, useEffect, useRef, forwardRef, useCallback } from 'react';
import {
  View,
  TextInput,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import { Colors, BorderRadius, FontSize, FontWeight, Spacing, Animation } from '../../lib/constants';

interface InputProps extends TextInputProps {
  label?: string;
  error?: string;
  icon?: React.ReactNode;
  rightAction?: React.ReactNode;
  maxCharacters?: number;
  containerStyle?: ViewStyle;
}

export const Input = forwardRef<TextInput, InputProps>(function Input(
  { label, error, icon, rightAction, maxCharacters, containerStyle, style, ...props },
  ref
) {
  const [isFocused, setIsFocused] = useState(false);
  const [charCount, setCharCount] = useState(props.value?.length ?? props.defaultValue?.length ?? 0);
  const borderColorAnim = useRef(new Animated.Value(0)).current;
  const shakeAnim = useRef(new Animated.Value(0)).current;
  const prevError = useRef<string | undefined>(undefined);

  // Animate border color on focus/blur
  useEffect(() => {
    Animated.timing(borderColorAnim, {
      toValue: isFocused ? 1 : 0,
      duration: Animation.normal,
      useNativeDriver: false,
    }).start();
  }, [isFocused, borderColorAnim]);

  // Shake animation when a new error appears
  useEffect(() => {
    if (error && error !== prevError.current) {
      const sequence = Animated.sequence([
        Animated.timing(shakeAnim, { toValue: 10, duration: 50, useNativeDriver: true }),
        Animated.timing(shakeAnim, { toValue: -10, duration: 50, useNativeDriver: true }),
        Animated.timing(shakeAnim, { toValue: 8, duration: 50, useNativeDriver: true }),
        Animated.timing(shakeAnim, { toValue: -8, duration: 50, useNativeDriver: true }),
        Animated.timing(shakeAnim, { toValue: 4, duration: 50, useNativeDriver: true }),
        Animated.timing(shakeAnim, { toValue: 0, duration: 50, useNativeDriver: true }),
      ]);
      sequence.start();
    }
    prevError.current = error;
  }, [error, shakeAnim]);

  const interpolatedBorderColor = borderColorAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [error ? Colors.error : Colors.border, error ? Colors.error : Colors.primary],
  });

  const handleChangeText = useCallback(
    (text: string) => {
      setCharCount(text.length);
      props.onChangeText?.(text);
    },
    [props.onChangeText],
  );

  const showCharCount = maxCharacters != null && props.multiline;

  return (
    <View style={[styles.container, containerStyle]}>
      {label && <Text style={styles.label}>{label}</Text>}
      <Animated.View
        style={[
          styles.inputWrapper,
          error ? styles.inputError : undefined,
          { borderColor: interpolatedBorderColor },
          { transform: [{ translateX: shakeAnim }] },
        ]}
      >
        {icon && <View style={styles.icon}>{icon}</View>}
        <TextInput
          ref={ref}
          style={[styles.input, icon ? styles.inputWithIcon : undefined, rightAction ? styles.inputWithRightAction : undefined, style]}
          placeholderTextColor={Colors.placeholder}
          accessibilityLabel={label || props.placeholder}
          accessibilityHint={error ? `Error: ${error}` : undefined}
          accessibilityState={{ disabled: props.editable === false }}
          maxLength={maxCharacters}
          onFocus={(e) => {
            setIsFocused(true);
            props.onFocus?.(e);
          }}
          onBlur={(e) => {
            setIsFocused(false);
            props.onBlur?.(e);
          }}
          onChangeText={handleChangeText}
          {...props}
          // Re-apply onChangeText after spread to ensure our wrapper is used
        />
        {rightAction && (
          <View style={styles.rightAction}>
            {rightAction}
          </View>
        )}
      </Animated.View>
      <View style={styles.bottomRow}>
        {error ? <Text style={styles.error}>{error}</Text> : <View />}
        {showCharCount && (
          <Text style={[styles.charCount, maxCharacters && charCount >= maxCharacters ? styles.charCountLimit : undefined]}>
            {charCount}/{maxCharacters}
          </Text>
        )}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    marginBottom: Spacing.lg,
  },
  label: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.medium,
    color: Colors.text,
    marginBottom: Spacing.xs,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.white,
  },
  inputError: {
    borderColor: Colors.error,
  },
  icon: {
    paddingLeft: Spacing.md,
  },
  rightAction: {
    paddingRight: Spacing.md,
  },
  input: {
    flex: 1,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
    fontSize: FontSize.md,
    color: Colors.text,
  },
  inputWithIcon: {
    paddingLeft: Spacing.sm,
  },
  inputWithRightAction: {
    paddingRight: Spacing.xs,
  },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    minHeight: 18,
    marginTop: Spacing.xs,
  },
  error: {
    fontSize: FontSize.xs,
    color: Colors.error,
    flex: 1,
  },
  charCount: {
    fontSize: FontSize.xs,
    color: Colors.textTertiary,
    marginLeft: Spacing.sm,
  },
  charCountLimit: {
    color: Colors.error,
  },
});
