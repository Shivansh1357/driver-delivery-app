import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert } from 'react-native';
import { Input } from '../../../components/ui/Input';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { useAuthStore } from '../../../stores/authStore';
import { useDeliveryStore } from '../../../stores/deliveryStore';
import { supabase } from '../../../lib/supabase';
import {
  Colors,
  FontSize,
  FontWeight,
  Spacing,
  BorderRadius,
} from '../../../lib/constants';

export function ProfileScreen() {
  const { driver, user, signOut, updateDriver } = useAuthStore();
  const { completedCount, totalCount } = useDeliveryStore();
  const [fullName, setFullName] = useState(driver?.full_name || '');
  const [isSaving, setIsSaving] = useState(false);
  const [isSeedLoading, setIsSeedLoading] = useState(false);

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
      Alert.alert('Success', 'Demo deliveries seeded! Pull to refresh on the deliveries screen.');
    }
  };

  const handleSignOut = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: signOut },
    ]);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Avatar section */}
      <View style={styles.avatarSection}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {(driver?.full_name || 'D')[0].toUpperCase()}
          </Text>
        </View>
        <Text style={styles.email}>{user?.email}</Text>
      </View>

      {/* Stats */}
      <Card style={styles.statsCard}>
        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>{completedCount()}</Text>
            <Text style={styles.statLabel}>Delivered</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>{totalCount()}</Text>
            <Text style={styles.statLabel}>Total</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>
              {totalCount() > 0
                ? `${Math.round((completedCount() / totalCount()) * 100)}%`
                : '0%'}
            </Text>
            <Text style={styles.statLabel}>Rate</Text>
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

      {/* Demo actions */}
      <Card style={styles.formCard}>
        <Text style={styles.sectionTitle}>Demo Actions</Text>
        <Button
          title="Seed Demo Deliveries"
          onPress={handleSeedData}
          variant="secondary"
          loading={isSeedLoading}
          style={styles.demoButton}
        />
        <Text style={styles.demoHint}>
          Adds 8 sample deliveries in Vancouver for testing
        </Text>
      </Card>

      {/* Sign out */}
      <Button
        title="Sign Out"
        onPress={handleSignOut}
        variant="outline"
        style={styles.signOutButton}
      />

      <Text style={styles.version}>Driver Delivery App v1.0.0</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xxxl * 2,
  },
  avatarSection: {
    alignItems: 'center',
    marginBottom: Spacing.xxl,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.md,
  },
  avatarText: {
    color: Colors.white,
    fontSize: FontSize.xxxl,
    fontWeight: FontWeight.bold,
  },
  email: {
    fontSize: FontSize.md,
    color: Colors.textSecondary,
  },
  statsCard: {
    marginBottom: Spacing.lg,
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
  formCard: {
    marginBottom: Spacing.lg,
  },
  sectionTitle: {
    fontSize: FontSize.lg,
    fontWeight: FontWeight.semibold,
    color: Colors.text,
    marginBottom: Spacing.lg,
  },
  demoButton: {
    marginBottom: Spacing.sm,
  },
  demoHint: {
    fontSize: FontSize.xs,
    color: Colors.textTertiary,
    textAlign: 'center',
  },
  signOutButton: {
    marginTop: Spacing.sm,
  },
  version: {
    fontSize: FontSize.xs,
    color: Colors.textTertiary,
    textAlign: 'center',
    marginTop: Spacing.xxl,
  },
});
