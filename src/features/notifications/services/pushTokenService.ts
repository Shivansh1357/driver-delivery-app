import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { supabase } from '../../../lib/supabase';

export async function registerPushToken(driverId: string): Promise<string | null> {
  console.log('[PUSH] Starting token registration...');
  console.log('[PUSH] Device.isDevice:', Device.isDevice);
  console.log('[PUSH] Platform:', Platform.OS);

  if (!Device.isDevice) {
    console.log('[PUSH] Not a physical device — skipping');
    return null;
  }

  // Check/request permission
  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  console.log('[PUSH] Existing permission:', existingStatus);

  let finalStatus = existingStatus;
  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
    console.log('[PUSH] Requested permission, got:', finalStatus);
  }

  if (finalStatus !== 'granted') {
    console.log('[PUSH] Permission NOT granted');
    return null;
  }

  // Set up Android notification channel
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('deliveries', {
      name: 'Deliveries',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#2563EB',
      sound: 'default',
    });
    console.log('[PUSH] Android channel created');
  }

  // Get project ID
  const projectId = Constants.expoConfig?.extra?.eas?.projectId;
  console.log('[PUSH] EAS projectId:', projectId);

  if (!projectId) {
    console.error('[PUSH] No EAS projectId — cannot get push token');
    return null;
  }

  // Get Expo push token
  const tokenData = await Notifications.getExpoPushTokenAsync({ projectId });
  const token = tokenData.data;
  console.log('[PUSH] Got token:', token);

  // Save to Supabase
  const { error } = await supabase
    .from('push_tokens')
    .upsert(
      {
        driver_id: driverId,
        expo_push_token: token,
        device_type: Platform.OS,
        is_active: true,
      } as any,
      { onConflict: 'driver_id,expo_push_token' }
    );

  if (error) {
    console.error('[PUSH] DB save failed:', error);
  } else {
    console.log('[PUSH] Token saved to DB');
  }

  return token;
}
