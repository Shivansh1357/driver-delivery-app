import React, { useState, useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Input } from '../../../components/ui/Input';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { Icon } from '../../../components/ui/Icon';
import { Avatar } from '../../../components/ui/Avatar';
import { useAuthStore } from '../../../stores/authStore';
import { useDeliveryStore } from '../../../stores/deliveryStore';
import { supabase } from '../../../lib/supabase';
import {
  Colors,
  FontSize,
  FontWeight,
  Spacing,
  BorderRadius,
  Shadows,
} from '../../../lib/constants';

const APP_VERSION = '1.0.0';

function CircularProgress({
  percentage,
  size = 64,
  strokeWidth = 5,
}: {
  percentage: number;
  size?: number;
  strokeWidth?: number;
}) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const filled = (percentage / 100) * circumference;
  const remaining = circumference - filled;

  // We'll use a View-based approach since react-native-svg may not be available
  // Fallback to a styled percentage ring
  const angle = (percentage / 100) * 360;

  return (
    <View
      style={[
        progressStyles.container,
        { width: size, height: size, borderRadius: size / 2 },
      ]}
    >
      {/* Background ring */}
      <View
        style={[
          progressStyles.ring,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            borderWidth: strokeWidth,
            borderColor: Colors.border,
          },
        ]}
      />
      {/* Foreground colored ring - using conic gradient workaround */}
      <View
        style={[
          progressStyles.ring,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            borderWidth: strokeWidth,
            borderColor: 'transparent',
            borderTopColor:
              percentage > 0 ? Colors.delivered : 'transparent',
            borderRightColor:
              percentage > 25 ? Colors.delivered : 'transparent',
            borderBottomColor:
              percentage > 50 ? Colors.delivered : 'transparent',
            borderLeftColor:
              percentage > 75 ? Colors.delivered : 'transparent',
            transform: [{ rotate: '-45deg' }],
          },
        ]}
      />
      <View style={progressStyles.inner}>
        <Text style={progressStyles.text}>{percentage}%</Text>
      </View>
    </View>
  );
}

const progressStyles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  ring: {
    position: 'absolute',
  },
  inner: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.bold,
    color: Colors.delivered,
  },
});

export function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const { driver, user, signOut, updateDriver } = useAuthStore();
  const { completedCount, totalCount, deliveries } = useDeliveryStore();
  const [fullName, setFullName] = useState(driver?.full_name || '');
  const [isSaving, setIsSaving] = useState(false);

  const completed = completedCount();
  const total = totalCount();
  const completionRate =
    total > 0 ? Math.round((completed / total) * 100) : 0;

  const todayStats = useMemo(() => {
    const todayStr = new Date().toISOString().split('T')[0];
    const deliveredToday = deliveries.filter(
      (d) =>
        d.status === 'delivered' &&
        d.delivered_at &&
        d.delivered_at.startsWith(todayStr)
    );
    return {
      deliveredToday: deliveredToday.length,
    };
  }, [deliveries]);

  const handleSave = async () => {
    setIsSaving(true);
    const result = await updateDriver({ full_name: fullName });
    setIsSaving(false);
    if (result.error) {
      Alert.alert('Error', result.error);
    } else {
      Alert.alert('Success', 'Profile updated!');
    }
  };

  const [isSeedLoading, setIsSeedLoading] = useState(false);

  const handleSeedData = async () => {
    if (!user) return;
    setIsSeedLoading(true);
    const { error } = await (supabase.rpc as any)('seed_demo_deliveries', {
      target_driver_id: user.id,
    });
    setIsSeedLoading(false);
    if (error) {
      Alert.alert('Error', error.message);
    } else {
      Alert.alert('Success', '8 demo deliveries added! Pull to refresh on the deliveries screen.');
    }
  };

  const [isPushTestLoading, setIsPushTestLoading] = useState(false);

  const handleTestPushNotification = async () => {
    if (!user) return;

    const beforeCount = totalCount();

    setIsPushTestLoading(true);

    const orderId = `ORD-PUSH-${Date.now().toString(36).toUpperCase()}`;

    const { error } = await (supabase.from('deliveries') as any).insert({
      order_id: orderId,
      driver_id: user.id,
      customer_name: 'Push Notification Test',
      customer_phone: '+1555000999',
      address: '500 Georgia St, Vancouver, BC V6B 4Y1',
      latitude: 49.2820,
      longitude: -123.1171,
      status: 'assigned',
      notes: 'Created to test push notification chain',
    });

    setIsPushTestLoading(false);

    if (error) {
      Alert.alert('Error', error.message);
    } else {
      Alert.alert(
        'Push Notification Triggered!',
        `Delivery ${orderId} inserted.\n\n` +
        `📊 Deliveries: ${beforeCount} → ${beforeCount + 1}\n\n` +
        'What just happened:\n' +
        '1. Postgres INSERT trigger fired\n' +
        '2. pg_net called Edge Function\n' +
        '3. Edge Function → Expo Push API\n' +
        '4. Realtime → delivery appeared in app\n\n' +
        'On a production build, you would see a push notification in the notification tray.\n' +
        'Expo Go (SDK 53+) cannot register push tokens — use a dev build for full push support.',
        [{ text: 'View Deliveries', onPress: () => navigation.goBack() },
         { text: 'OK' }]
      );
    }
  };

  const handleSignOut = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: signOut },
    ]);
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={[
        styles.contentContainer,
        { paddingBottom: Spacing.xxxl },
      ]}
    >
      {/* Gradient header with avatar */}
      <LinearGradient
        colors={[Colors.primary, Colors.primaryDark]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.gradientHeader}
      >
        <View
          style={styles.avatarSection}
          accessible
          accessibilityLabel={`Profile for ${driver?.full_name || 'Driver'}, ${user?.email}`}
        >
          <Avatar name={driver?.full_name || 'Driver'} size={88} />
          <Text style={styles.driverName}>
            {driver?.full_name || 'Driver'}
          </Text>
          <Text style={styles.email}>{user?.email}</Text>
        </View>
      </LinearGradient>

      <View style={styles.content}>
        {/* Completion rate + stats */}
        <Card style={styles.statsCard}>
          <View style={styles.completionRow}>
            <CircularProgress percentage={completionRate} size={68} strokeWidth={5} />
            <View style={styles.completionInfo}>
              <Text style={styles.completionTitle}>Completion Rate</Text>
              <Text style={styles.completionSubtitle}>
                {completed} of {total} deliveries completed
              </Text>
            </View>
          </View>

          <View style={styles.statsDividerHorizontal} />

          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>{completed}</Text>
              <Text style={styles.statLabel}>Delivered</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>{total}</Text>
              <Text style={styles.statLabel}>Total</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>{total - completed}</Text>
              <Text style={styles.statLabel}>Remaining</Text>
            </View>
          </View>
        </Card>

        {/* Today's Stats */}
        <Card style={styles.todayCard}>
          <View style={styles.todayHeader}>
            <Icon name="bar-chart" size={18} color={Colors.primary} />
            <Text style={styles.sectionTitle}>Today's Stats</Text>
          </View>
          <View style={styles.todayRow}>
            <View style={styles.todayStat}>
              <Text style={styles.todayNumber}>
                {todayStats.deliveredToday}
              </Text>
              <Text style={styles.todayLabel}>Delivered Today</Text>
            </View>
          </View>
        </Card>

        {/* Edit profile */}
        <Card style={styles.formCard}>
          <Text style={styles.sectionTitle}>Edit Profile</Text>
          <Input
            label="Full Name"
            value={fullName}
            onChangeText={setFullName}
            placeholder="Your name"
          />
          <Input
            label="Phone"
            value={driver?.phone || ''}
            editable={false}
            placeholder="Not verified"
          />
          <Button
            title="Save Changes"
            onPress={handleSave}
            loading={isSaving}
          />
        </Card>

        {/* Demo tools */}
        <Card style={styles.formCard}>
          <Text style={styles.sectionTitle}>Demo Tools</Text>

          <Text style={styles.seedDescription}>
            Add 8 sample deliveries across Vancouver for testing.
          </Text>
          <Button
            title="Seed Demo Deliveries"
            onPress={handleSeedData}
            variant="secondary"
            loading={isSeedLoading}
            style={{ marginBottom: Spacing.lg }}
          />

          <Text style={styles.seedDescription}>
            Insert a new delivery to trigger the full push notification chain:
            Postgres trigger → Edge Function → Expo Push API.
          </Text>
          <Button
            title="🔔  Test Push Notification"
            onPress={handleTestPushNotification}
            variant="outline"
            loading={isPushTestLoading}
          />
        </Card>

        {/* Sign out */}
        <Button
          title="Sign Out"
          onPress={handleSignOut}
          variant="outline"
          style={styles.signOutButton}
          textStyle={styles.signOutText}
        />

        <Text style={styles.version}>
          Driver Delivery App v{APP_VERSION}
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  contentContainer: {},
  gradientHeader: {
    paddingTop: Spacing.xxl,
    paddingBottom: Spacing.xxxl + Spacing.md,
    alignItems: 'center',
  },
  avatarSection: {
    alignItems: 'center',
  },
  avatar: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.md,
    borderWidth: 3,
    borderColor: 'rgba(255, 255, 255, 0.4)',
  },
  avatarText: {
    color: Colors.white,
    fontSize: FontSize.xxxl,
    fontWeight: FontWeight.bold,
  },
  driverName: {
    fontSize: FontSize.xl,
    fontWeight: FontWeight.bold,
    color: Colors.white,
    marginBottom: Spacing.xs,
  },
  email: {
    fontSize: FontSize.sm,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  content: {
    padding: Spacing.lg,
    marginTop: -Spacing.xl,
  },
  statsCard: {
    marginBottom: Spacing.lg,
  },
  completionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  completionInfo: {
    flex: 1,
    marginLeft: Spacing.lg,
  },
  completionTitle: {
    fontSize: FontSize.lg,
    fontWeight: FontWeight.semibold,
    color: Colors.text,
  },
  completionSubtitle: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  statsDividerHorizontal: {
    height: 1,
    backgroundColor: Colors.borderLight,
    marginBottom: Spacing.md,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statNumber: {
    fontSize: FontSize.xxl,
    fontWeight: FontWeight.bold,
    color: Colors.text,
  },
  statLabel: {
    fontSize: FontSize.xs,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  statDivider: {
    width: 1,
    height: 32,
    backgroundColor: Colors.border,
  },
  todayCard: {
    marginBottom: Spacing.lg,
  },
  todayHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  todayIcon: {
    marginRight: Spacing.sm,
  },
  todayRow: {
    flexDirection: 'row',
  },
  todayStat: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: Spacing.sm,
    backgroundColor: Colors.deliveredBg,
    borderRadius: BorderRadius.md,
  },
  todayNumber: {
    fontSize: FontSize.xxl,
    fontWeight: FontWeight.bold,
    color: Colors.delivered,
  },
  todayLabel: {
    fontSize: FontSize.xs,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  formCard: {
    marginBottom: Spacing.lg,
  },
  sectionTitle: {
    fontSize: FontSize.lg,
    fontWeight: FontWeight.semibold,
    color: Colors.text,
    marginBottom: Spacing.lg,
  },
  demoHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.md,
  },
  demoBadge: {
    backgroundColor: Colors.warningBg,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: BorderRadius.sm,
  },
  demoBadgeText: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.bold,
    color: Colors.warning,
  },
  demoDescription: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    lineHeight: 20,
    marginBottom: Spacing.md,
  },
  demoButton: {
    marginBottom: Spacing.sm,
  },
  demoHint: {
    fontSize: FontSize.xs,
    color: Colors.textTertiary,
    textAlign: 'center',
  },
  seedDescription: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    marginBottom: Spacing.lg,
    lineHeight: 20,
  },
  signOutButton: {
    marginTop: Spacing.sm,
    borderColor: Colors.error,
    borderWidth: 1.5,
  },
  signOutText: {
    color: Colors.error,
  },
  version: {
    fontSize: FontSize.xs,
    color: Colors.textTertiary,
    textAlign: 'center',
    marginTop: Spacing.xxl,
  },
});
