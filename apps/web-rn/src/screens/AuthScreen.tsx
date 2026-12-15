/**
 * @benchrs/web-rn - Auth Screen (Login, SignUp)
 */

import React, { useState } from 'react';
import { View, ScrollView, StyleSheet, Pressable } from 'react-native';
import { Button, Text, Input, Card } from '@benchrs/ui';
import { useAuthStore } from '@benchrs/core';

type AuthTab = 'login' | 'signup';

export function AuthScreen() {
  const [tab, setTab] = useState<AuthTab>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const { login, error, isLoading } = useAuthStore();

  const handleLogin = async () => {
    if (!email || !password) return;
    try {
      await login(email, password);
    } catch (err) {
      console.error('Login failed:', err);
    }
  };

  const handleSignUp = async () => {
    if (!email || !password || !name) return;
    // TODO: Implement signup
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.logoContainer}>
        <Text variant="h1" style={styles.logo}>
          ⚽ Benchrs
        </Text>
        <Text variant="body" color="#666666" style={{ textAlign: 'center', marginTop: 8 }}>
          Manage your team, track statistics, win matches
        </Text>
      </View>

      <View style={styles.tabContainer}>
        <Pressable
          onPress={() => setTab('login')}
          style={[styles.tabButton, tab === 'login' && styles.tabButtonActive]}
        >
          <Text
            variant="label"
            color={tab === 'login' ? '#007AFF' : '#666666'}
          >
            Login
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setTab('signup')}
          style={[styles.tabButton, tab === 'signup' && styles.tabButtonActive]}
        >
          <Text
            variant="label"
            color={tab === 'signup' ? '#007AFF' : '#666666'}
          >
            Sign Up
          </Text>
        </Pressable>
      </View>

      <Card style={styles.formCard}>
        {tab === 'login' ? (
          <>
            <Text variant="h3" style={{ marginBottom: 16 }}>
              Welcome Back
            </Text>

            <Input
              placeholder="Email"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              disabled={isLoading}
            />

            <Input
              placeholder="Password"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              disabled={isLoading}
              style={{ marginTop: 12 }}
            />

            {error && (
              <Text variant="caption" color="#FF3B30" style={{ marginTop: 8 }}>
                {error}
              </Text>
            )}

            <Button
              onPress={handleLogin}
              disabled={isLoading}
              fullWidth
              style={{ marginTop: 20 }}
            >
              {isLoading ? 'Logging in...' : 'Login'}
            </Button>

            <Text
              variant="caption"
              color="#666666"
              style={{ textAlign: 'center', marginTop: 16 }}
            >
              Forgot password?{' '}
              <Text variant="caption" color="#007AFF">
                Reset here
              </Text>
            </Text>
          </>
        ) : (
          <>
            <Text variant="h3" style={{ marginBottom: 16 }}>
              Create Account
            </Text>

            <Input
              placeholder="Full Name"
              value={name}
              onChangeText={setName}
              disabled={isLoading}
            />

            <Input
              placeholder="Email"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              disabled={isLoading}
              style={{ marginTop: 12 }}
            />

            <Input
              placeholder="Password"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              disabled={isLoading}
              style={{ marginTop: 12 }}
            />

            {error && (
              <Text variant="caption" color="#FF3B30" style={{ marginTop: 8 }}>
                {error}
              </Text>
            )}

            <Button
              onPress={handleSignUp}
              disabled={isLoading}
              fullWidth
              style={{ marginTop: 20 }}
            >
              {isLoading ? 'Creating account...' : 'Sign Up'}
            </Button>
          </>
        )}
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
  },
  logoContainer: {
    marginTop: 60,
    marginBottom: 40,
    alignItems: 'center',
  },
  logo: {
    fontSize: 48,
  },
  tabContainer: {
    flexDirection: 'row',
    marginBottom: 24,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  tabButton: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
  },
  tabButtonActive: {
    borderBottomWidth: 2,
    borderBottomColor: '#007AFF',
  },
  formCard: {
    marginBottom: 40,
  },
});
