/**
 * @benchrs/web-rn - Navigation Setup
 */

import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useAuthStore } from '@benchrs/core';

import { AuthScreen } from '../screens/AuthScreen';
import { EventsScreen } from '../screens/EventsScreen';
import { TeamScreen } from '../screens/TeamScreen';
import { StatsScreen } from '../screens/StatsScreen';
import { ChatScreen } from '../screens/ChatScreen';
import { CalendarScreen } from '../screens/CalendarScreen';
import { ProfileScreen } from '../screens/ProfileScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

export function RootNavigator() {
  const { isAuthenticated } = useAuthStore();

  if (!isAuthenticated) {
    return (
      <NavigationContainer>
        <Stack.Navigator>
          <Stack.Screen
            name="Auth"
            component={AuthScreen}
            options={{ headerShown: false }}
          />
        </Stack.Navigator>
      </NavigationContainer>
    );
  }

  return (
    <NavigationContainer>
      <Tab.Navigator
        screenOptions={({ route }) => ({
          tabBarIcon: ({ focused }) => {
            const icons: Record<string, string> = {
              Events: focused ? '⚽' : '⚽',
              Team: focused ? '👥' : '👥',
              Stats: focused ? '📊' : '📊',
              Chat: focused ? '💬' : '💬',
              Calendar: focused ? '📅' : '📅',
              Profile: focused ? '👤' : '👤',
            };
            return icons[route.name] || '📱';
          },
          tabBarActiveTintColor: '#007AFF',
          tabBarInactiveTintColor: '#666666',
          headerShown: false,
        })}
      >
        <Tab.Screen
          name="Events"
          component={EventsScreen}
          options={{ title: 'Events' }}
        />
        <Tab.Screen
          name="Team"
          component={TeamScreen}
          options={{ title: 'Team' }}
        />
        <Tab.Screen
          name="Stats"
          component={StatsScreen}
          options={{ title: 'Stats' }}
        />
        <Tab.Screen
          name="Chat"
          component={ChatScreen}
          options={{ title: 'Chat' }}
        />
        <Tab.Screen
          name="Calendar"
          component={CalendarScreen}
          options={{ title: 'Calendar' }}
        />
        <Tab.Screen
          name="Profile"
          component={ProfileScreen}
          options={{ title: 'Profile' }}
        />
      </Tab.Navigator>
    </NavigationContainer>
  );
}
