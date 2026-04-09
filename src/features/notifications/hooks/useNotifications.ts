import { useEffect } from 'react';
import Constants from 'expo-constants';
import { useAuthStore } from '../../../stores/authStore';
import { useDeliveryStore } from '../../../stores/deliveryStore';

// Push notifications are NOT supported in Expo Go (SDK 53+).
// They only work in development builds and production builds.
// We skip all notification code when running in Expo Go.
const isExpoGo = Constants.appOwnership === 'expo';

export function useNotifications() {
  const user = useAuthStore((s) => s.user);
  const { fetchDeliveries } = useDeliveryStore();

  useEffect(() => {
    if (!user || isExpoGo) return;

    let notificationSub: any = null;
    let responseSub: any = null;

    (async () => {
      try {
        const Notifications = require('expo-notifications');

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
        try {
          const { registerPushToken } = require('../services/pushTokenService');
          await registerPushToken(user.id);
        } catch {
          // Token registration not available
        }

        // Foreground: refresh deliveries when notification arrives
        notificationSub = Notifications.addNotificationReceivedListener(() => {
          fetchDeliveries();
        });

        // Tap: refresh deliveries and navigate
        responseSub = Notifications.addNotificationResponseReceivedListener(() => {
          fetchDeliveries();
        });
      } catch {
        // expo-notifications not available
      }
    })();

    return () => {
      notificationSub?.remove();
      responseSub?.remove();
    };
  }, [user?.id]);
}
