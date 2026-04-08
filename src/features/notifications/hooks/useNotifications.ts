import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';
import { useAuthStore } from '../../../stores/authStore';
import { useDeliveryStore } from '../../../stores/deliveryStore';

let Notifications: typeof import('expo-notifications') | null = null;
try {
  Notifications = require('expo-notifications');
} catch {
  // expo-notifications not available (e.g. Expo Go SDK 53+)
  console.warn('expo-notifications not available — push notifications disabled');
}

export function useNotifications() {
  const user = useAuthStore((s) => s.user);
  const { fetchDeliveries } = useDeliveryStore();
  const notificationListener = useRef<any>(null);
  const responseListener = useRef<any>(null);

  useEffect(() => {
    if (!user || !Notifications) return;

    try {
      // Configure notification handler
      Notifications.setNotificationHandler({
        handleNotification: async () => ({
          shouldShowAlert: true,
          shouldPlaySound: true,
          shouldSetBadge: false,
          shouldShowBanner: true,
          shouldShowList: true,
        }),
      });

      // Register push token
      (async () => {
        try {
          const { registerPushToken } = require('../services/pushTokenService');
          await registerPushToken(user.id);
        } catch (e) {
          console.warn('Failed to register push token:', e);
        }
      })();

      // Handle foreground notifications
      notificationListener.current =
        Notifications.addNotificationReceivedListener(() => {
          fetchDeliveries();
        });

      // Handle notification taps
      responseListener.current =
        Notifications.addNotificationResponseReceivedListener(() => {
          fetchDeliveries();
        });
    } catch (e) {
      console.warn('Notifications setup failed:', e);
    }

    return () => {
      notificationListener.current?.remove();
      responseListener.current?.remove();
    };
  }, [user?.id]);
}
