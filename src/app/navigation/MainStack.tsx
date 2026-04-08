import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { DeliveriesScreen } from '../../features/deliveries/screens/DeliveriesScreen';
import { DeliveryDetailScreen } from '../../features/deliveries/screens/DeliveryDetailScreen';
import { OptimisedRouteScreen } from '../../features/route/screens/OptimisedRouteScreen';
import { ProfileScreen } from '../../features/auth/screens/ProfileScreen';
import { Colors, FontWeight } from '../../lib/constants';

export type MainStackParamList = {
  Deliveries: undefined;
  DeliveryDetail: { deliveryId: string };
  OptimisedRoute: undefined;
  Profile: undefined;
};

const Stack = createNativeStackNavigator<MainStackParamList>();

export function MainStack() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: Colors.background },
        headerShadowVisible: false,
        headerTitleStyle: { fontWeight: FontWeight.bold },
        headerTintColor: Colors.text,
        contentStyle: { backgroundColor: Colors.background },
      }}
    >
      <Stack.Screen
        name="Deliveries"
        component={DeliveriesScreen}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="DeliveryDetail"
        component={DeliveryDetailScreen}
        options={{
          title: 'Delivery Details',
          headerBackTitle: 'Back',
        }}
      />
      <Stack.Screen
        name="OptimisedRoute"
        component={OptimisedRouteScreen}
        options={{
          title: 'Optimised Route',
          headerBackTitle: 'Back',
        }}
      />
      <Stack.Screen
        name="Profile"
        component={ProfileScreen}
        options={{
          title: 'Profile',
          headerBackTitle: 'Back',
        }}
      />
    </Stack.Navigator>
  );
}
