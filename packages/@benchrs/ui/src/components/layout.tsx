/**
 * @benchrs/ui - Layout Components
 */

import React from 'react';
import { View, ViewStyle, StyleProp, SafeAreaView, Platform } from 'react-native';

export interface HeaderProps {
  title?: string;
  subtitle?: string;
  left?: React.ReactNode;
  right?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

export const Header: React.FC<HeaderProps> = ({
  title,
  subtitle,
  left,
  right,
  style,
}) => (
  <SafeAreaView
    style={[
      {
        backgroundColor: '#FFFFFF',
        borderBottomColor: '#E0E0E0',
        borderBottomWidth: 1,
        paddingHorizontal: 16,
        paddingVertical: 12,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
      },
      style,
    ]}
  >
    <View style={{ flex: 1 }}>{left}</View>
    <View style={{ flex: 2, justifyContent: 'center', alignItems: 'center' }}>
      {title && <Text variant="h3">{title}</Text>}
      {subtitle && <Text variant="caption">{subtitle}</Text>}
    </View>
    <View style={{ flex: 1, alignItems: 'flex-end' }}>{right}</View>
  </SafeAreaView>
);

export interface TabBarProps {
  tabs: Array<{
    id: string;
    label: string;
    icon?: React.ReactNode;
    badge?: number;
  }>;
  activeTab?: string;
  onTabChange?: (tabId: string) => void;
  style?: StyleProp<ViewStyle>;
}

export const TabBar: React.FC<TabBarProps> = ({
  tabs,
  activeTab,
  onTabChange,
  style,
}) => (
  <View
    style={[
      {
        flexDirection: 'row',
        backgroundColor: '#FFFFFF',
        borderTopColor: '#E0E0E0',
        borderTopWidth: 1,
        paddingHorizontal: 8,
      },
      style,
    ]}
  >
    {tabs.map((tab) => (
      <Pressable
        key={tab.id}
        onPress={() => onTabChange?.(tab.id)}
        style={({pressed}) => [
          {
            flex: 1,
            paddingVertical: 12,
            alignItems: 'center',
            justifyContent: 'center',
            borderTopWidth: activeTab === tab.id ? 3 : 0,
            borderTopColor: activeTab === tab.id ? '#007AFF' : 'transparent',
            opacity: pressed ? 0.7 : 1,
          },
        ]}
      >
        {tab.icon}
        <Text
          variant="caption"
          color={activeTab === tab.id ? '#007AFF' : '#666666'}
          style={{ marginTop: 4 }}
        >
          {tab.label}
        </Text>
        {tab.badge ? (
          <View
            style={{
              position: 'absolute',
              top: 8,
              right: 8,
              backgroundColor: '#FF3B30',
              borderRadius: 10,
              paddingHorizontal: 6,
              paddingVertical: 2,
            }}
          >
            <Text variant="caption" color="#FFFFFF">
              {tab.badge}
            </Text>
          </View>
        ) : null}
      </Pressable>
    ))}
  </View>
);

export interface DrawerProps {
  items: Array<{
    id: string;
    label: string;
    icon?: React.ReactNode;
    onPress?: () => void;
  }>;
  onClose?: () => void;
}

export const Drawer: React.FC<DrawerProps> = ({ items, onClose }) => (
  <View
    style={{
      backgroundColor: '#FFFFFF',
      minWidth: 250,
      height: '100%',
      paddingTop: 16,
      borderRightColor: '#E0E0E0',
      borderRightWidth: 1,
    }}
  >
    {items.map((item) => (
      <Pressable
        key={item.id}
        onPress={item.onPress}
        style={({ pressed }) => [
          {
            paddingHorizontal: 16,
            paddingVertical: 12,
            flexDirection: 'row',
            alignItems: 'center',
            opacity: pressed ? 0.7 : 1,
          },
        ]}
      >
        {item.icon}
        <Text style={{ marginLeft: 12 }}>{item.label}</Text>
      </Pressable>
    ))}
  </View>
);

export interface ModalProps {
  visible?: boolean;
  title?: string;
  onClose?: () => void;
  children: React.ReactNode;
}

export const Modal: React.FC<ModalProps> = ({ visible, title, onClose, children }) => {
  if (!visible) return null;

  return (
    <View
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'flex-end',
      }}
    >
      <Pressable onPress={onClose} />
      <View
        style={{
          backgroundColor: '#FFFFFF',
          borderTopLeftRadius: 16,
          borderTopRightRadius: 16,
          padding: 16,
          maxHeight: '80%',
        }}
      >
        {title && <Text variant="h3">{title}</Text>}
        <View style={{ marginTop: 16 }}>{children}</View>
      </View>
    </View>
  );
};

/**
 * Import Text and other components
 */
import { Text, Button, Card } from './ui';
import { Pressable } from 'react-native';
