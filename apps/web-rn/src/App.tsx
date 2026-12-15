/**
 * @benchrs/web-rn - Main App Component
 */

import React, { useEffect } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';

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
    <QueryClientProvider client={queryClient}>
      <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
        <RootNavigator />
      </div>
    </QueryClientProvider>
  );
}
