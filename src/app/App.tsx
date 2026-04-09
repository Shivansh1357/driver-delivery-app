import React from 'react';
import { StatusBar, StyleSheet } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { RootNavigator } from './navigation/RootNavigator';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { useNotifications } from '../features/notifications/hooks/useNotifications';
import { Colors } from '../lib/constants';

function AppContent() {
  useNotifications();

  return (
    <>
      <StatusBar barStyle="dark-content" backgroundColor={Colors.background} />
      <RootNavigator />
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <SafeAreaProvider>
        <AppContent />
      </SafeAreaProvider>
    </ErrorBoundary>
  );
}
