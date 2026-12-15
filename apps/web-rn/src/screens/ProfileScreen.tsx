/**
 * @benchrs/web-rn - Profile Screen
 */

import React from 'react';
import { View, ScrollView, StyleSheet, Pressable } from 'react-native';
import { Button, Text, Card } from '@benchrs/ui';
import { useAuthStore, useUIStore } from '@benchrs/core';

export function ProfileScreen() {
  const { user, logout } = useAuthStore();
  const { isDarkMode, toggleDarkMode } = useUIStore();

  return (
    <ScrollView style={styles.container}>
      {/* Profile Header */}
      <Card style={styles.profileCard}>
        <View
          style={{
            width: 80,
            height: 80,
            borderRadius: 40,
            backgroundColor: '#E0E0E0',
            justifyContent: 'center',
            alignItems: 'center',
            marginBottom: 12,
          }}
        >
          <Text style={{ fontSize: 36 }}>👤</Text>
        </View>
        <Text variant="h2">{user?.email || 'User'}</Text>
        <Text variant="caption" color="#666666">
          Joined {new Date().getFullYear()}
        </Text>
      </Card>

      {/* Settings */}
      <Text variant="h3" style={{ marginHorizontal: 16, marginTop: 24, marginBottom: 12 }}>
        Settings
      </Text>

      <Card style={{ marginHorizontal: 16, marginBottom: 12 }}>
        <Pressable
          onPress={toggleDarkMode}
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <Text variant="body">Dark Mode</Text>
          <Text variant="body">{isDarkMode ? '🌙' : '☀️'}</Text>
        </Pressable>
      </Card>

      <Card style={{ marginHorizontal: 16, marginBottom: 12 }}>
        <Pressable
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <Text variant="body">Notifications</Text>
          <Text variant="body">→</Text>
        </Pressable>
      </Card>

      <Card style={{ marginHorizontal: 16, marginBottom: 12 }}>
        <Pressable
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <Text variant="body">Privacy & Security</Text>
          <Text variant="body">→</Text>
        </Pressable>
      </Card>

      {/* Logout */}
      <Button
        variant="danger"
        fullWidth
        onPress={logout}
        style={{ marginHorizontal: 16, marginTop: 24, marginBottom: 40 }}
      >
        Logout
      </Button>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F5F5' },
  profileCard: { marginHorizontal: 16, marginTop: 16, alignItems: 'center' },
});
