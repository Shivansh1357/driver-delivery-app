import { useEffect } from 'react';
import * as Notifications from 'expo-notifications';
import { useAuthStore } from '../../../stores/authStore';
import { useDeliveryStore } from '../../../stores/deliveryStore';
import { registerPushToken } from '../services/pushTokenService';

export function useNotifications() {
  const user = useAuthStore((s) => s.user);
  const { fetchDeliveries } = useDeliveryStore();

  useEffect(() => {
    if (!user) return;

    // Configure notification display behavior (foreground)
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
    registerPushToken(user.id).catch((e) =>
      console.warn('[NOTIFICATIONS] Token registration failed:', e)
    );

    // Foreground: refresh deliveries when notification arrives
    const notificationSub = Notifications.addNotificationReceivedListener(() => {
      console.log('[NOTIFICATIONS] Foreground notification received');
      fetchDeliveries();
    });

    // Tap: refresh deliveries
    const responseSub = Notifications.addNotificationResponseReceivedListener(() => {
      console.log('[NOTIFICATIONS] Notification tapped');
      fetchDeliveries();
    });

    return () => {
      notificationSub.remove();
      responseSub.remove();
    };
  }, [user?.id]);
}
