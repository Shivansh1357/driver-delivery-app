import React, { useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { navigationRef } from '../../lib/navigationRef';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { AuthStack } from './AuthStack';
import { MainStack } from './MainStack';
import { PhoneVerificationScreen } from '../../features/auth/screens/PhoneVerificationScreen';
import { useAuthStore } from '../../stores/authStore';
import { supabase } from '../../lib/supabase';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { Colors } from '../../lib/constants';

const Stack = createNativeStackNavigator();

export function RootNavigator() {
  const { session, driver, isLoading, isInitialized, initialize, setSession, fetchDriver } =
    useAuthStore();

  useEffect(() => {
    initialize();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setSession(session);
        if (session) {
          fetchDriver();
        }
      }
    );

    return () => subscription.unsubscribe();
  }, []);

  if (!isInitialized || isLoading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  const isAuthenticated = !!session;
  const isPhoneVerified = driver?.phone_verified ?? false;

  return (
    <NavigationContainer ref={navigationRef}>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {!isAuthenticated ? (
          <Stack.Screen name="Auth" component={AuthStack} />
        ) : !isPhoneVerified ? (
          <Stack.Screen
            name="PhoneVerification"
            component={PhoneVerificationScreen}
          />
        ) : (
          <Stack.Screen name="Main" component={MainStack} />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.background,
  },
});
