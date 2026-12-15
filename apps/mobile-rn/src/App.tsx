/**
 * @benchrs/mobile-rn - Main App Component
 */

import React, { useEffect } from 'react';
import { StatusBar, Platform } from 'react-native';
import { QueryClientProvider } from '@tanstack/react-query';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import * as SplashScreen from 'expo-splash-screen';

import { RootNavigator } from './navigation/RootNavigator';
import { queryClient } from '@benchrs/data';
import { useAuthStore } from '@benchrs/core';
import { getNotificationManager } from '@benchrs/data';

// Keep splash screen visible until ready
SplashScreen.preventAutoHideAsync().catch(() => {});

export default function App() {
  const { restoreSession } = useAuthStore();
  const [isReady, setIsReady] = React.useState(false);

  useEffect(() => {
    const initApp = async () => {
      try {
        // Restore user session
        await restoreSession();

        // Initialize notifications
        if (Platform.OS !== 'web') {
          const notificationManager = await getNotificationManager();
          const pushToken = await notificationManager.registerForPushNotifications();

          if (pushToken) {
            console.log('Push token registered:', pushToken);
            // Send token to backend
          }

          // Handle incoming notifications
          notificationManager.onNotificationResponse((response) => {
            console.log('Notification tapped:', response);
            // Handle notification tap
          });
        }
      } catch (error) {
        console.error('App initialization error:', error);
      } finally {
        setIsReady(true);
        await SplashScreen.hideAsync();
      }
    };

    initApp();
  }, []);

  if (!isReady) {
    return null;
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <QueryClientProvider client={queryClient}>
        <StatusBar
          barStyle="dark-content"
          backgroundColor="#FFFFFF"
          translucent={false}
        />
        <RootNavigator />
      </QueryClientProvider>
    </GestureHandlerRootView>
  );
}
