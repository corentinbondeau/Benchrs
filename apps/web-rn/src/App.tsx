/**
 * @benchrs/web-rn - Main App Component
 */

import React, { useEffect } from 'react';
import { StatusBar } from 'react-native';
import { QueryClientProvider } from '@tanstack/react-query';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { RootNavigator } from './navigation/RootNavigator';
import { queryClient } from '@benchrs/data';
import { useAuthStore } from '@benchrs/core';

export default function App() {
  const { restoreSession } = useAuthStore();

  useEffect(() => {
    // Restore user session from storage on app launch
    restoreSession();
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <QueryClientProvider client={queryClient}>
        <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
        <RootNavigator />
      </QueryClientProvider>
    </GestureHandlerRootView>
  );
}
