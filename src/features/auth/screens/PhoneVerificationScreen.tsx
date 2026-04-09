import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { Colors, FontSize, FontWeight, Spacing, BorderRadius, Shadows } from '../../../lib/constants';
import { Icon } from '../../../components/ui/Icon';
import { useAuthStore } from '../../../stores/authStore';
import { supabase } from '../../../lib/supabase';

export function PhoneVerificationScreen() {
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState<'phone' | 'otp'>('phone');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [isLoading, setIsLoading] = useState(false);
  const [resendTimer, setResendTimer] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [focusedIndex, setFocusedIndex] = useState<number | null>(null);

  const otpRefs = useRef<(TextInput | null)[]>([]);
  const { updateDriver, signOut } = useAuthStore();

  useEffect(() => {
    if (resendTimer > 0) {
      const timer = setTimeout(() => setResendTimer(resendTimer - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [resendTimer]);

  // Demo OTP code — in production, Supabase sends a real SMS via Twilio/MessageBird.
  // Phone OTP requires a paid SMS provider (Twilio, Vonage, etc.) which is not
  // included in the free Supabase tier. The full flow is implemented:
  //   1. supabase.auth.signInWithOtp({ phone }) — sends SMS
  //   2. supabase.auth.verifyOtp({ phone, token, type: 'sms' }) — verifies code
  // See README.md for details on enabling real SMS verification.
  const DEMO_OTP = '123456';
  const [useDemoMode, setUseDemoMode] = useState(false);

  const handleSendOTP = async () => {
    const trimmedPhone = phone.trim();
    if (!trimmedPhone || trimmedPhone.length < 10) {
      setError('Please enter a valid phone number with country code (e.g. +1234567890)');
      return;
    }

    const formattedPhone = trimmedPhone.startsWith('+') ? trimmedPhone : `+${trimmedPhone}`;

    setIsLoading(true);
    setError(null);

    // Attempt real Supabase Phone OTP first
    const { error: otpError } = await supabase.auth.signInWithOtp({
      phone: formattedPhone,
    });

    if (otpError) {
      // SMS provider not configured — use demo mode with fixed OTP
      console.warn('Phone SMS provider not configured, using demo OTP (123456)');
      setUseDemoMode(true);
      setStep('otp');
      setResendTimer(60);
      // Show toast so user knows the demo code
      Alert.alert(
        'Demo Mode',
        'SMS provider is not configured.\n\nUse OTP code: 123456',
        [{ text: 'Got it' }]
      );
    } else {
      // Real OTP sent via SMS
      setUseDemoMode(false);
      setStep('otp');
      setResendTimer(60);
      Alert.alert('Code Sent', `A 6-digit code has been sent to ${formattedPhone}`, [{ text: 'OK' }]);
    }

    setIsLoading(false);
  };

  const handleVerifyOTP = async () => {
    const code = otp.join('');
    if (code.length !== 6) {
      setError('Please enter the 6-digit code');
      return;
    }

    setIsLoading(true);
    setError(null);

    const formattedPhone = phone.trim().startsWith('+') ? phone.trim() : `+${phone.trim()}`;

    if (useDemoMode) {
      // Demo mode: verify against fixed OTP
      if (code !== DEMO_OTP) {
        setError('Invalid code. Demo OTP is 123456');
        setIsLoading(false);
        return;
      }

      // Code matches — mark phone as verified
      const result = await updateDriver({
        phone: formattedPhone,
        phone_verified: true,
      });

      if (result.error) {
        setError(result.error);
        setIsLoading(false);
        return;
      }
    } else {
      // Production mode: verify via Supabase Auth
      const { error: verifyError } = await supabase.auth.verifyOtp({
        phone: formattedPhone,
        token: code,
        type: 'sms',
      });

      if (verifyError) {
        setError(verifyError.message);
        setIsLoading(false);
        return;
      }

      // Verified — update driver profile
      const result = await updateDriver({
        phone: formattedPhone,
        phone_verified: true,
      });

      if (result.error) {
        setError(result.error);
        setIsLoading(false);
        return;
      }
    }

    setIsLoading(false);
  };

  const handleOTPChange = (value: string, index: number) => {
    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);

    // Auto-focus next input
    if (value && index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOTPKeyPress = (key: string, index: number) => {
    if (key === 'Backspace' && !otp[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  const handleSkipVerification = async () => {
    // Allow skipping for demo purposes
    setIsLoading(true);
    await updateDriver({ phone_verified: true });
    setIsLoading(false);
  };

  const formatTimer = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  if (step === 'phone') {
    return (
      <View
        style={[
          styles.container,
          { paddingTop: insets.top, paddingBottom: insets.bottom },
        ]}
      >
        {/* Progress indicator */}
        <View style={styles.topBar}>
          <View style={styles.progressContainer}>
            <View style={styles.progressDotDone} />
            <View style={styles.progressLine} />
            <View style={styles.progressDotActive} />
          </View>
          <Text style={styles.progressLabel}>Step 2 of 2</Text>
        </View>

        <View style={styles.content}>
          <View style={styles.iconCard}>
            <Icon name="smartphone" size={40} color={Colors.primary} />
          </View>
          <Text style={styles.title} accessibilityRole="header">
            Verify Your Phone
          </Text>
          <Text style={styles.subtitle}>
            We'll send a verification code to confirm your identity
          </Text>

          <View style={styles.formArea}>
            <Input
              label="Phone Number"
              placeholder="+1 (234) 567-8900"
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
              containerStyle={styles.input}
            />

            {error && (
              <View style={styles.errorContainer}>
                <Icon name="alert-triangle" size={14} color={Colors.error} />
                <Text style={styles.errorText} accessibilityRole="alert">
                  {error}
                </Text>
              </View>
            )}

            <Button
              title="Send Verification Code"
              onPress={handleSendOTP}
              loading={isLoading}
              size="lg"
              style={styles.button}
            />
          </View>

          {/* Bottom actions - less prominent */}
          <View style={styles.bottomActions}>
            <TouchableOpacity
              onPress={handleSkipVerification}
              style={styles.skipButton}
              accessibilityRole="button"
              accessibilityLabel="Skip verification for demo"
            >
              <Text style={styles.skipText}>Skip for now (demo)</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={signOut}
              style={styles.signOutButton}
              accessibilityRole="button"
              accessibilityLabel="Sign out"
            >
              <Text style={styles.signOutText}>Sign Out</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  }

  return (
    <View
      style={[
        styles.container,
        { paddingTop: insets.top, paddingBottom: insets.bottom },
      ]}
    >
      {/* Top bar with back button and progress */}
      <View style={styles.topBar}>
        <TouchableOpacity
          onPress={() => {
            setStep('phone');
            setOtp(['', '', '', '', '', '']);
            setError(null);
          }}
          style={styles.backButton}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Icon name="arrow-left" size={20} color={Colors.primary} />
          <Text style={styles.backLabel}>Back</Text>
        </TouchableOpacity>
        <View style={styles.progressContainerSmall}>
          <View style={styles.progressDotDone} />
          <View style={styles.progressLineDone} />
          <View style={styles.progressDotActive} />
        </View>
      </View>

      <View style={styles.content}>
        <View style={styles.iconCard}>
          <Icon name="lock" size={40} color={Colors.primary} />
        </View>
        <Text style={styles.title} accessibilityRole="header">
          Enter Verification Code
        </Text>
        <Text style={styles.subtitle}>
          {useDemoMode
            ? 'Enter the demo verification code:'
            : 'We sent a 6-digit code to'}
          {'\n'}
          <Text style={styles.phoneHighlight}>
            {useDemoMode ? '123456' : phone}
          </Text>
        </Text>

        <View
          style={styles.otpContainer}
          accessibilityLabel="6-digit verification code"
        >
          {otp.map((digit, index) => (
            <TextInput
              key={index}
              ref={(ref) => {
                otpRefs.current[index] = ref;
              }}
              style={[
                styles.otpInput,
                digit ? styles.otpInputFilled : undefined,
                focusedIndex === index && styles.otpInputFocused,
              ]}
              value={digit}
              onChangeText={(value) =>
                handleOTPChange(value.slice(-1), index)
              }
              onKeyPress={({ nativeEvent }) =>
                handleOTPKeyPress(nativeEvent.key, index)
              }
              onFocus={() => setFocusedIndex(index)}
              onBlur={() => setFocusedIndex(null)}
              keyboardType="number-pad"
              maxLength={1}
              selectTextOnFocus
              accessibilityLabel={`Digit ${index + 1} of 6`}
            />
          ))}
        </View>

        {error && (
          <View style={styles.errorContainer}>
            <Icon name="alert-triangle" size={14} color={Colors.error} />
            <Text style={styles.errorText} accessibilityRole="alert">
              {error}
            </Text>
          </View>
        )}

        <Button
          title="Verify"
          onPress={handleVerifyOTP}
          loading={isLoading}
          size="lg"
          style={styles.button}
        />

        {/* Resend timer as a countdown badge */}
        <View style={styles.resendArea}>
          {resendTimer > 0 ? (
            <View style={styles.timerBadge}>
              <Text style={styles.timerBadgeText}>
                Resend available in {formatTimer(resendTimer)}
              </Text>
            </View>
          ) : (
            <TouchableOpacity
              onPress={handleSendOTP}
              style={styles.resendButton}
              accessibilityRole="button"
              accessibilityLabel="Resend code"
            >
              <Text style={styles.resendText}>Resend code</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },

  // Top bar
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.xxl,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.sm,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    position: 'absolute',
    left: Spacing.xxl,
    top: Spacing.lg,
    zIndex: 1,
  },
  backArrow: {},
  backLabel: {
    fontSize: FontSize.md,
    color: Colors.primary,
    fontWeight: FontWeight.medium,
  },

  // Progress
  progressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.xs,
  },
  progressContainerSmall: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  progressDotDone: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: Colors.delivered,
  },
  progressDotActive: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: Colors.primary,
    borderWidth: 2,
    borderColor: Colors.primaryBg,
  },
  progressLine: {
    width: 40,
    height: 2,
    backgroundColor: Colors.border,
    marginHorizontal: Spacing.xs,
  },
  progressLineDone: {
    width: 40,
    height: 2,
    backgroundColor: Colors.delivered,
    marginHorizontal: Spacing.xs,
  },
  progressLabel: {
    fontSize: FontSize.xs,
    color: Colors.textTertiary,
    fontWeight: FontWeight.medium,
    marginLeft: Spacing.sm,
  },

  content: {
    flex: 1,
    justifyContent: 'center',
    padding: Spacing.xxl,
    alignItems: 'center',
  },
  iconCard: {
    width: 88,
    height: 88,
    borderRadius: BorderRadius.xl,
    backgroundColor: Colors.white,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.xl,
    ...Shadows.lg,
  },
  icon: {},
  title: {
    fontSize: FontSize.xxl,
    fontWeight: FontWeight.bold,
    color: Colors.text,
    marginBottom: Spacing.sm,
  },
  subtitle: {
    fontSize: FontSize.md,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginBottom: Spacing.xxxl,
    lineHeight: 22,
  },
  phoneHighlight: {
    fontWeight: FontWeight.semibold,
    color: Colors.text,
  },
  formArea: {
    width: '100%',
  },
  input: {
    width: '100%',
  },
  button: {
    width: '100%',
    marginTop: Spacing.lg,
  },

  // Error
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.errorBg,
    padding: Spacing.md,
    borderRadius: BorderRadius.sm,
    marginBottom: Spacing.sm,
    borderLeftWidth: 3,
    borderLeftColor: Colors.error,
    width: '100%',
  },
  errorIcon: {
    marginRight: Spacing.sm,
  },
  errorText: {
    color: Colors.error,
    fontSize: FontSize.sm,
    flex: 1,
  },

  // OTP
  otpContainer: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginBottom: Spacing.xl,
  },
  otpInput: {
    width: 56,
    height: 64,
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: BorderRadius.md,
    textAlign: 'center',
    fontSize: FontSize.xxl,
    fontWeight: FontWeight.bold,
    color: Colors.text,
    backgroundColor: Colors.white,
  },
  otpInputFilled: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryBg,
  },
  otpInputFocused: {
    borderColor: Colors.primaryDark,
    borderWidth: 2,
    ...Shadows.sm,
  },

  // Resend
  resendArea: {
    marginTop: Spacing.xxl,
    alignItems: 'center',
  },
  timerBadge: {
    backgroundColor: Colors.borderLight,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.full,
  },
  timerBadgeText: {
    fontSize: FontSize.sm,
    color: Colors.textTertiary,
    fontWeight: FontWeight.medium,
  },
  resendButton: {
    paddingVertical: Spacing.sm,
  },
  resendText: {
    fontSize: FontSize.md,
    color: Colors.primary,
    fontWeight: FontWeight.semibold,
  },

  // Bottom actions
  bottomActions: {
    marginTop: 'auto',
    alignItems: 'center',
    paddingTop: Spacing.xxl,
  },
  skipButton: {
    paddingVertical: Spacing.sm,
  },
  skipText: {
    fontSize: FontSize.sm,
    color: Colors.textTertiary,
  },
  signOutButton: {
    marginTop: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  signOutText: {
    fontSize: FontSize.xs,
    color: Colors.textTertiary,
  },
});
