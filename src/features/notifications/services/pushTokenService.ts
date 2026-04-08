import * as Device from 'expo-device';
import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { supabase } from '../../../lib/supabase';

let Notifications: typeof import('expo-notifications') | null = null;
try {
  Notifications = require('expo-notifications');
} catch {
  console.warn('expo-notifications not available');
}

export async function registerPushToken(driverId: string): Promise<string | null> {
  if (!Notifications) return null;

  if (!Device.isDevice) {
    console.log('Push notifications require a physical device');
    return null;
  }

  try {
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== 'granted') {
      console.log('Push notification permission not granted');
      return null;
    }

    const projectId = Constants.expoConfig?.extra?.eas?.projectId;
    const tokenData = await Notifications.getExpoPushTokenAsync({
      projectId,
    });

    const token = tokenData.data;

    // Upsert token to database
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
      console.error('Failed to save push token:', error);
    }

    return token;
  } catch (e) {
    console.warn('Push token registration failed:', e);
    return null;
  }
}

export function configurePushNotifications() {
  if (!Notifications) return;

  try {
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: true,
        shouldShowBanner: true,
        shouldShowList: true,
      }),
    });

    if (Platform.OS === 'android') {
      Notifications.setNotificationChannelAsync('deliveries', {
        name: 'Deliveries',
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#2563EB',
      });
    }
  } catch (e) {
    console.warn('Notification configuration failed:', e);
  }
}
