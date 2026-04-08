import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { Colors, FontSize, FontWeight, Spacing, BorderRadius } from '../../../lib/constants';
import { useAuthStore } from '../../../stores/authStore';
import { supabase } from '../../../lib/supabase';

export function PhoneVerificationScreen() {
  const [step, setStep] = useState<'phone' | 'otp'>('phone');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [isLoading, setIsLoading] = useState(false);
  const [resendTimer, setResendTimer] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const otpRefs = useRef<(TextInput | null)[]>([]);
  const { updateDriver, signOut } = useAuthStore();

  useEffect(() => {
    if (resendTimer > 0) {
      const timer = setTimeout(() => setResendTimer(resendTimer - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [resendTimer]);

  const handleSendOTP = async () => {
    if (!phone.trim() || phone.trim().length < 10) {
      setError('Please enter a valid phone number');
      return;
    }

    setIsLoading(true);
    setError(null);

    // For demo purposes, skip actual OTP and go straight to verification
    // In production, you'd use supabase.auth.signInWithOtp({ phone })
    setStep('otp');
    setResendTimer(60);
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

    // For demo: accept any 6-digit code
    // In production: supabase.auth.verifyOtp({ phone, token: code, type: 'sms' })
    const result = await updateDriver({
      phone: phone.trim(),
      phone_verified: true,
    });

    if (result.error) {
      setError(result.error);
      setIsLoading(false);
      return;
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

  if (step === 'phone') {
    return (
      <View style={styles.container}>
        <View style={styles.content}>
          <Text style={styles.icon}>📱</Text>
          <Text style={styles.title}>Verify Your Phone</Text>
          <Text style={styles.subtitle}>
            We'll send a verification code to confirm your identity
          </Text>

          <Input
            label="Phone Number"
            placeholder="+1 (234) 567-8900"
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
            containerStyle={styles.input}
          />

          {error && <Text style={styles.error}>{error}</Text>}

          <Button
            title="Send Verification Code"
            onPress={handleSendOTP}
            loading={isLoading}
            size="lg"
            style={styles.button}
          />

          <TouchableOpacity onPress={handleSkipVerification} style={styles.skipButton}>
            <Text style={styles.skipText}>Skip for now (demo)</Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={signOut} style={styles.signOutButton}>
            <Text style={styles.signOutText}>Sign Out</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.icon}>🔐</Text>
        <Text style={styles.title}>Enter Verification Code</Text>
        <Text style={styles.subtitle}>
          We sent a 6-digit code to {phone}
        </Text>

        <View style={styles.otpContainer}>
          {otp.map((digit, index) => (
            <TextInput
              key={index}
              ref={(ref) => { otpRefs.current[index] = ref; }}
              style={[styles.otpInput, digit ? styles.otpInputFilled : undefined]}
              value={digit}
              onChangeText={(value) => handleOTPChange(value.slice(-1), index)}
              onKeyPress={({ nativeEvent }) => handleOTPKeyPress(nativeEvent.key, index)}
              keyboardType="number-pad"
              maxLength={1}
              selectTextOnFocus
            />
          ))}
        </View>

        {error && <Text style={styles.error}>{error}</Text>}

        <Button
          title="Verify"
          onPress={handleVerifyOTP}
          loading={isLoading}
          size="lg"
          style={styles.button}
        />

        <TouchableOpacity
          onPress={handleSendOTP}
          disabled={resendTimer > 0}
          style={styles.resendButton}
        >
          <Text style={[styles.resendText, resendTimer > 0 && styles.resendDisabled]}>
            {resendTimer > 0 ? `Resend code in ${resendTimer}s` : 'Resend code'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => { setStep('phone'); setOtp(['', '', '', '', '', '']); }}
          style={styles.backButton}
        >
          <Text style={styles.backText}>Change phone number</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    padding: Spacing.xxl,
    alignItems: 'center',
  },
  icon: {
    fontSize: 56,
    marginBottom: Spacing.lg,
  },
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
  input: {
    width: '100%',
  },
  button: {
    width: '100%',
    marginTop: Spacing.lg,
  },
  error: {
    color: Colors.error,
    fontSize: FontSize.sm,
    textAlign: 'center',
    marginBottom: Spacing.sm,
  },
  otpContainer: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginBottom: Spacing.xl,
  },
  otpInput: {
    width: 48,
    height: 56,
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: BorderRadius.md,
    textAlign: 'center',
    fontSize: FontSize.xl,
    fontWeight: FontWeight.bold,
    color: Colors.text,
    backgroundColor: Colors.white,
  },
  otpInputFilled: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryBg,
  },
  resendButton: {
    marginTop: Spacing.xl,
  },
  resendText: {
    fontSize: FontSize.md,
    color: Colors.primary,
    fontWeight: FontWeight.medium,
  },
  resendDisabled: {
    color: Colors.textTertiary,
  },
  backButton: {
    marginTop: Spacing.lg,
  },
  backText: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
  },
  skipButton: {
    marginTop: Spacing.xl,
  },
  skipText: {
    fontSize: FontSize.md,
    color: Colors.textSecondary,
  },
  signOutButton: {
    marginTop: Spacing.lg,
  },
  signOutText: {
    fontSize: FontSize.sm,
    color: Colors.error,
  },
});
