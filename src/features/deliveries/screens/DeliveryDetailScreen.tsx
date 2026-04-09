import React, { useState, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Linking,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import MapView, { Marker, Circle } from 'react-native-maps';
import { StatusBadge } from '../components/StatusBadge';
import { Icon } from '../../../components/ui/Icon';
import { useDeliveryStore } from '../../../stores/deliveryStore';
import {
  Colors,
  FontSize,
  FontWeight,
  Spacing,
  BorderRadius,
  Shadows,
  STATUS_CONFIG,
} from '../../../lib/constants';
import type { DeliveryStatus } from '../../../lib/types/database';
import * as Haptics from 'expo-haptics';

type DetailRouteParams = {
  DeliveryDetail: { deliveryId: string };
};

const STATUS_TRANSITIONS: Record<DeliveryStatus, { next: DeliveryStatus; label: string; icon: string }[]> = {
  pending: [{ next: 'assigned', label: 'Accept Delivery', icon: 'clipboard-check' }],
  assigned: [
    { next: 'in_transit', label: 'Start Delivery', icon: 'truck' },
    { next: 'failed', label: 'Report Issue', icon: 'alert-triangle' },
  ],
  in_transit: [
    { next: 'delivered', label: 'Mark Delivered', icon: 'check-circle' },
    { next: 'failed', label: 'Report Issue', icon: 'alert-triangle' },
  ],
  delivered: [],
  failed: [],
};

function formatDate(dateString: string | null): string {
  if (!dateString) return '—';
  const d = new Date(dateString);
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

export function DeliveryDetailScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const route = useRoute<RouteProp<DetailRouteParams, 'DeliveryDetail'>>();
  const { deliveryId } = route.params;

  const delivery = useDeliveryStore((s) => s.getDeliveryById(deliveryId));
  const { updateDeliveryStatus, updateNotes, reportFailed } = useDeliveryStore();

  const [isEditingNotes, setIsEditingNotes] = useState(false);
  const [notesText, setNotesText] = useState(delivery?.notes || '');
  const [isUpdating, setIsUpdating] = useState(false);

  const handleStatusTransition = useCallback(async (newStatus: DeliveryStatus) => {
    if (!delivery) return;

    if (newStatus === 'failed') {
      Alert.alert(
        'Report Issue',
        'Why can\'t this delivery be completed?',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Customer Unavailable', onPress: () => doReportFailed('Customer unavailable') },
          { text: 'Wrong Address', onPress: () => doReportFailed('Wrong address') },
          { text: 'Other', onPress: () => doReportFailed('Other issue') },
        ]
      );
      return;
    }

    setIsUpdating(true);
    Haptics.notificationAsync(
      newStatus === 'delivered'
        ? Haptics.NotificationFeedbackType.Success
        : Haptics.NotificationFeedbackType.Warning
    );

    const result = await updateDeliveryStatus(delivery.id, newStatus);
    setIsUpdating(false);

    if (result.error) {
      Alert.alert('Error', result.error);
    }
  }, [delivery, updateDeliveryStatus]);

  const doReportFailed = useCallback(async (reason: string) => {
    if (!delivery) return;
    setIsUpdating(true);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    const result = await reportFailed(delivery.id, reason);
    setIsUpdating(false);
    if (result.error) {
      Alert.alert('Error', result.error);
    }
  }, [delivery, reportFailed]);

  const handleSaveNotes = useCallback(async () => {
    if (!delivery) return;
    setIsUpdating(true);
    const result = await updateNotes(delivery.id, notesText.trim());
    setIsUpdating(false);
    if (result.error) {
      Alert.alert('Error', result.error);
    } else {
      setIsEditingNotes(false);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
  }, [delivery, notesText, updateNotes]);

  if (!delivery) {
    return (
      <View style={[styles.container, styles.center]}>
        <Icon name="alert-circle" size={48} color={Colors.textTertiary} />
        <Text style={styles.notFoundText}>Delivery not found</Text>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.goBackButton}>
          <Text style={styles.goBackText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const transitions = STATUS_TRANSITIONS[delivery.status] || [];
  const statusConfig = STATUS_CONFIG[delivery.status];

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingBottom: Spacing.xxl }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Status Banner */}
        <View style={[styles.statusBanner, { backgroundColor: statusConfig.bg }]}>
          <StatusBadge status={delivery.status} size="large" />
          <Text style={[styles.statusLabel, { color: statusConfig.color }]}>
            {delivery.status === 'delivered' ? 'Completed' :
             delivery.status === 'in_transit' ? 'On the way' :
             delivery.status === 'failed' ? 'Issue reported' :
             'Waiting to start'}
          </Text>
        </View>

        {/* Order Info */}
        <View style={styles.section}>
          <Text style={styles.orderId}>{delivery.order_id}</Text>
          <Text style={styles.createdAt}>Created {formatDate(delivery.created_at)}</Text>
          {delivery.delivered_at && (
            <Text style={styles.deliveredAt}>Delivered {formatDate(delivery.delivered_at)}</Text>
          )}
        </View>

        {/* Customer Info */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Customer</Text>
          <View style={styles.infoCard}>
            <View style={styles.infoRow}>
              <Icon name="user" size={16} color={Colors.textSecondary} />
              <Text style={styles.infoText}>{delivery.customer_name}</Text>
            </View>
            {delivery.customer_phone && (
              <TouchableOpacity
                style={styles.infoRow}
                onPress={() => Linking.openURL(`tel:${delivery.customer_phone!.replace(/\s+/g, '')}`)}
              >
                <Icon name="phone" size={16} color={Colors.primary} />
                <Text style={[styles.infoText, { color: Colors.primary }]}>{delivery.customer_phone}</Text>
                <Icon name="chevron-right" size={16} color={Colors.textTertiary} />
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Address with inline map */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Delivery Address</Text>
          <View style={styles.mapCard}>
            <MapView
              style={styles.miniMap}
              initialRegion={{
                latitude: delivery.latitude,
                longitude: delivery.longitude,
                latitudeDelta: 0.006,
                longitudeDelta: 0.006,
              }}
              scrollEnabled={false}
              zoomEnabled={false}
              rotateEnabled={false}
              pitchEnabled={false}
              showsUserLocation={false}
              showsMyLocationButton={false}
              showsCompass={false}
              toolbarEnabled={false}
              liteMode={Platform.OS === 'android'}
            >
              <Circle
                center={{ latitude: delivery.latitude, longitude: delivery.longitude }}
                radius={60}
                fillColor="rgba(37, 99, 235, 0.08)"
                strokeColor="rgba(37, 99, 235, 0.2)"
                strokeWidth={1}
              />
              <Marker
                coordinate={{ latitude: delivery.latitude, longitude: delivery.longitude }}
                anchor={{ x: 0.5, y: 1 }}
              >
                <View style={styles.markerContainer}>
                  <View style={styles.markerBubble}>
                    <Icon name="map-pin" size={16} color={Colors.white} />
                  </View>
                  <View style={styles.markerArrow} />
                </View>
              </Marker>
            </MapView>

            {/* Address overlay at bottom of map */}
            <View style={styles.addressOverlay}>
              <View style={styles.addressOverlayContent}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.addressText} numberOfLines={2}>{delivery.address}</Text>
                  <Text style={styles.coordsText}>
                    {delivery.latitude.toFixed(4)}, {delivery.longitude.toFixed(4)}
                  </Text>
                </View>
                <TouchableOpacity
                  style={styles.openMapsBtn}
                  onPress={() => {
                    const encoded = encodeURIComponent(delivery.address);
                    const url = Platform.select({
                      ios: `maps:0,0?q=${encoded}`,
                      android: `geo:0,0?q=${encoded}`,
                      default: `https://maps.google.com/?q=${encoded}`,
                    });
                    if (url) Linking.openURL(url);
                  }}
                  activeOpacity={0.7}
                >
                  <Icon name="navigation" size={16} color={Colors.white} />
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </View>

        {/* Notes */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Notes</Text>
            {!isEditingNotes && delivery.status !== 'delivered' && delivery.status !== 'failed' && (
              <TouchableOpacity
                onPress={() => {
                  setNotesText(delivery.notes || '');
                  setIsEditingNotes(true);
                }}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Icon name="edit-3" size={16} color={Colors.primary} />
              </TouchableOpacity>
            )}
          </View>
          {isEditingNotes ? (
            <View style={styles.notesEditContainer}>
              <TextInput
                style={styles.notesInput}
                value={notesText}
                onChangeText={setNotesText}
                placeholder="Add delivery notes..."
                placeholderTextColor={Colors.placeholder}
                multiline
                numberOfLines={3}
                textAlignVertical="top"
                autoFocus
              />
              <View style={styles.notesActions}>
                <TouchableOpacity
                  style={styles.notesCancelBtn}
                  onPress={() => setIsEditingNotes(false)}
                >
                  <Text style={styles.notesCancelText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.notesSaveBtn, isUpdating && styles.btnDisabled]}
                  onPress={handleSaveNotes}
                  disabled={isUpdating}
                >
                  <Text style={styles.notesSaveText}>
                    {isUpdating ? 'Saving...' : 'Save'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            <View style={styles.notesDisplay}>
              {delivery.notes ? (
                <Text style={styles.notesText}>{delivery.notes}</Text>
              ) : (
                <Text style={styles.notesPlaceholder}>No notes added</Text>
              )}
            </View>
          )}
        </View>

        {/* Status Timeline */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Status Timeline</Text>
          <View style={styles.timeline}>
            {(['assigned', 'in_transit', 'delivered'] as DeliveryStatus[]).map((s, i) => {
              const isCompleted = getStatusOrder(delivery.status) >= getStatusOrder(s);
              const isCurrent = delivery.status === s;
              const config = STATUS_CONFIG[s];
              return (
                <View key={s} style={styles.timelineItem}>
                  <View style={styles.timelineLeft}>
                    <View style={[
                      styles.timelineDot,
                      isCompleted && { backgroundColor: config.color },
                      isCurrent && styles.timelineDotCurrent,
                    ]}>
                      {isCompleted && <Icon name="check" size={10} color={Colors.white} strokeWidth={3} />}
                    </View>
                    {i < 2 && (
                      <View style={[
                        styles.timelineLine,
                        isCompleted && getStatusOrder(delivery.status) > getStatusOrder(s) && { backgroundColor: config.color },
                      ]} />
                    )}
                  </View>
                  <Text style={[
                    styles.timelineLabel,
                    isCompleted && { color: Colors.text, fontWeight: FontWeight.medium },
                    isCurrent && { color: config.color, fontWeight: FontWeight.bold },
                  ]}>
                    {config.label}
                  </Text>
                </View>
              );
            })}
          </View>
        </View>

        {/* Action Buttons */}
        {transitions.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Actions</Text>
            <View style={styles.actionButtons}>
              {transitions.map((t) => {
                const isDestructive = t.next === 'failed';
                const isPrimary = t.next === 'delivered' || t.next === 'in_transit';
                return (
                  <TouchableOpacity
                    key={t.next}
                    style={[
                      styles.actionButton,
                      isPrimary && styles.actionButtonPrimary,
                      isDestructive && styles.actionButtonDestructive,
                      isUpdating && styles.btnDisabled,
                    ]}
                    onPress={() => handleStatusTransition(t.next)}
                    disabled={isUpdating}
                    activeOpacity={0.8}
                  >
                    <Icon
                      name={t.icon as any}
                      size={18}
                      color={isPrimary ? Colors.white : isDestructive ? Colors.failed : Colors.primary}
                    />
                    <Text style={[
                      styles.actionButtonText,
                      isPrimary && styles.actionButtonTextPrimary,
                      isDestructive && styles.actionButtonTextDestructive,
                    ]}>
                      {isUpdating ? 'Updating...' : t.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function getStatusOrder(status: DeliveryStatus): number {
  const order: Record<DeliveryStatus, number> = {
    pending: 0,
    assigned: 1,
    in_transit: 2,
    delivered: 3,
    failed: -1,
  };
  return order[status] ?? 0;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    padding: Spacing.lg,
  },
  notFoundText: {
    fontSize: FontSize.lg,
    color: Colors.textSecondary,
    marginTop: Spacing.md,
  },
  goBackButton: {
    marginTop: Spacing.lg,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.xl,
    backgroundColor: Colors.primary,
    borderRadius: BorderRadius.md,
  },
  goBackText: {
    color: Colors.white,
    fontWeight: FontWeight.bold,
  },
  statusBanner: {
    paddingVertical: Spacing.xl,
    paddingHorizontal: Spacing.lg,
    borderRadius: BorderRadius.lg,
    alignItems: 'center',
    gap: Spacing.sm,
    marginBottom: Spacing.xl,
  },
  statusLabel: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.medium,
  },
  section: {
    marginBottom: Spacing.xl,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionTitle: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.bold,
    color: Colors.textTertiary,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: Spacing.sm,
  },
  orderId: {
    fontSize: FontSize.xxl,
    fontWeight: FontWeight.bold,
    color: Colors.text,
  },
  createdAt: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    marginTop: Spacing.xs,
  },
  deliveredAt: {
    fontSize: FontSize.sm,
    color: Colors.delivered,
    fontWeight: FontWeight.medium,
    marginTop: Spacing.xs,
  },
  infoCard: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    overflow: 'hidden',
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.lg,
    gap: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  infoText: {
    flex: 1,
    fontSize: FontSize.md,
    color: Colors.text,
  },
  mapCard: {
    borderRadius: BorderRadius.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.borderLight,
    ...Shadows.md,
  },
  miniMap: {
    height: 180,
    width: '100%',
  },
  markerContainer: {
    alignItems: 'center',
  },
  markerBubble: {
    backgroundColor: Colors.primary,
    borderRadius: 20,
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: Colors.white,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 6,
  },
  markerArrow: {
    width: 0,
    height: 0,
    borderLeftWidth: 6,
    borderRightWidth: 6,
    borderTopWidth: 8,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderTopColor: Colors.white,
    marginTop: -1,
  },
  addressOverlay: {
    backgroundColor: Colors.surface,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
  },
  addressOverlayContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  addressText: {
    fontSize: FontSize.md,
    color: Colors.text,
    lineHeight: 22,
  },
  coordsText: {
    fontSize: FontSize.xs,
    color: Colors.textTertiary,
    marginTop: 2,
    fontFamily: 'Courier',
  },
  openMapsBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadows.md,
  },
  notesEditContainer: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.primary,
    overflow: 'hidden',
  },
  notesInput: {
    padding: Spacing.lg,
    fontSize: FontSize.md,
    color: Colors.text,
    minHeight: 80,
  },
  notesActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    padding: Spacing.sm,
    gap: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
  },
  notesCancelBtn: {
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    borderRadius: BorderRadius.sm,
  },
  notesCancelText: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    fontWeight: FontWeight.medium,
  },
  notesSaveBtn: {
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    borderRadius: BorderRadius.sm,
    backgroundColor: Colors.primary,
  },
  notesSaveText: {
    fontSize: FontSize.sm,
    color: Colors.white,
    fontWeight: FontWeight.bold,
  },
  notesDisplay: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.md,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  notesText: {
    fontSize: FontSize.md,
    color: Colors.text,
    lineHeight: 22,
  },
  notesPlaceholder: {
    fontSize: FontSize.md,
    color: Colors.textTertiary,
    fontStyle: 'italic',
  },
  timeline: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.md,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  timelineItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    minHeight: 40,
  },
  timelineLeft: {
    alignItems: 'center',
    width: 24,
    marginRight: Spacing.md,
  },
  timelineDot: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: Colors.borderLight,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: Colors.border,
  },
  timelineDotCurrent: {
    borderWidth: 3,
  },
  timelineLine: {
    width: 2,
    flex: 1,
    minHeight: 16,
    backgroundColor: Colors.borderLight,
  },
  timelineLabel: {
    fontSize: FontSize.md,
    color: Colors.textTertiary,
    paddingTop: 1,
  },
  actionButtons: {
    gap: Spacing.md,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.lg,
    paddingHorizontal: Spacing.xl,
    borderRadius: BorderRadius.md,
    gap: Spacing.sm,
    backgroundColor: Colors.surface,
    borderWidth: 1.5,
    borderColor: Colors.primary,
  },
  actionButtonPrimary: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
    ...Shadows.md,
  },
  actionButtonDestructive: {
    backgroundColor: Colors.errorBg,
    borderColor: Colors.failed,
  },
  actionButtonText: {
    fontSize: FontSize.lg,
    fontWeight: FontWeight.bold,
    color: Colors.primary,
  },
  actionButtonTextPrimary: {
    color: Colors.white,
  },
  actionButtonTextDestructive: {
    color: Colors.failed,
  },
  btnDisabled: {
    opacity: 0.5,
  },
});
