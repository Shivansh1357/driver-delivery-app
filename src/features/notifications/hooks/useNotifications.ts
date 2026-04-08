import { useEffect, useRef } from 'react';
import * as Notifications from 'expo-notifications';
import type { EventSubscription } from 'expo-modules-core';
import { useAuthStore } from '../../../stores/authStore';
import { useDeliveryStore } from '../../../stores/deliveryStore';
import {
  registerPushToken,
  configurePushNotifications,
} from '../services/pushTokenService';

export function useNotifications() {
  const user = useAuthStore((s) => s.user);
  const { fetchDeliveries } = useDeliveryStore();
  const notificationListener = useRef<EventSubscription | null>(null);
  const responseListener = useRef<EventSubscription | null>(null);

  useEffect(() => {
    if (!user) return;

    configurePushNotifications();
    registerPushToken(user.id);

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

    return () => {
      notificationListener.current?.remove();
      responseListener.current?.remove();
    };
  }, [user?.id]);
}
