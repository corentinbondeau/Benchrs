/**
 * @benchrs/ui - Button Component
 */

import React from 'react';
import { View, Pressable, ViewStyle, StyleProp } from 'react-native';
import type { Platform } from '@benchrs/shared';

export interface ButtonProps {
  onPress?: () => void;
  disabled?: boolean;
  loading?: boolean;
  variant?: 'primary' | 'secondary' | 'tertiary' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  fullWidth?: boolean;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export const Button = React.forwardRef<View, ButtonProps>(
  (
    {
      onPress,
      disabled = false,
      loading = false,
      variant = 'primary',
      size = 'md',
      fullWidth = false,
      children,
      style,
      testID,
    },
    ref
  ) => {
    const isDisabled = disabled || loading;

    const variantStyles = {
      primary: { backgroundColor: '#007AFF', borderColor: '#007AFF' },
      secondary: { backgroundColor: '#E8E8E8', borderColor: '#E8E8E8' },
      tertiary: { backgroundColor: 'transparent', borderColor: '#007AFF' },
      danger: { backgroundColor: '#FF3B30', borderColor: '#FF3B30' },
    };

    const sizeStyles = {
      sm: { paddingVertical: 8, paddingHorizontal: 12, borderRadius: 6 },
      md: { paddingVertical: 12, paddingHorizontal: 16, borderRadius: 8 },
      lg: { paddingVertical: 16, paddingHorizontal: 24, borderRadius: 10 },
    };

    const textColorByVariant = {
      primary: '#FFFFFF',
      secondary: '#000000',
      tertiary: '#007AFF',
      danger: '#FFFFFF',
    };

    return (
      <Pressable
        ref={ref}
        onPress={onPress}
        disabled={isDisabled}
        style={({ pressed }) => [
          {
            opacity: isDisabled ? 0.5 : pressed ? 0.7 : 1,
            ...variantStyles[variant],
            ...sizeStyles[size],
            width: fullWidth ? '100%' : 'auto',
            flexDirection: 'row',
            justifyContent: 'center',
            alignItems: 'center',
            borderWidth: 1,
          },
          style,
        ]}
        testID={testID}
      >
        {typeof children === 'string' ? (
          <Text
            style={{
              color: textColorByVariant[variant],
              fontSize: size === 'sm' ? 14 : size === 'md' ? 16 : 18,
              fontWeight: '600',
            } as any}
          >
            {children}
          </Text>
        ) : (
          children
        )}
      </Pressable>
    );
  }
);

Button.displayName = 'Button';

/**
 * Text Component
 */
export interface TextProps {
  variant?: 'h1' | 'h2' | 'h3' | 'body' | 'caption' | 'label';
  color?: string;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  numberOfLines?: number;
  testID?: string;
}

export const Text = React.forwardRef<any, TextProps>(
  ({ variant = 'body', color = '#000000', children, style, numberOfLines, testID }, ref) => {
    const variantStyles = {
      h1: { fontSize: 32, fontWeight: '600', lineHeight: 40 },
      h2: { fontSize: 24, fontWeight: '600', lineHeight: 32 },
      h3: { fontSize: 20, fontWeight: '600', lineHeight: 28 },
      body: { fontSize: 16, fontWeight: '400', lineHeight: 24 },
      caption: { fontSize: 12, fontWeight: '400', lineHeight: 18 },
      label: { fontSize: 14, fontWeight: '500', lineHeight: 20 },
    };

    return (
      <View
        ref={ref}
        {...{
          style: [
            {
              ...variantStyles[variant],
              color,
            },
            style,
          ],
          numberOfLines,
          testID,
        } as any}
      >
        {children}
      </View>
    );
  }
);

Text.displayName = 'Text';

/**
 * Card Component
 */
export interface CardProps {
  children: React.ReactNode;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export const Card = React.forwardRef<View, CardProps>(
  ({ children, onPress, style, testID }, ref) => (
    <Pressable
      ref={ref}
      onPress={onPress}
      style={({ pressed }) => [
        {
          backgroundColor: '#FFFFFF',
          borderRadius: 12,
          padding: 16,
          borderColor: '#E0E0E0',
          borderWidth: 1,
          opacity: pressed ? 0.8 : 1,
          marginVertical: 8,
        },
        style,
      ]}
      testID={testID}
    >
      {children}
    </Pressable>
  )
);

Card.displayName = 'Card';

/**
 * Input Component
 */
export interface InputProps {
  value?: string;
  onChangeText?: (text: string) => void;
  placeholder?: string;
  secureTextEntry?: boolean;
  disabled?: boolean;
  keyboardType?: 'default' | 'email-address' | 'numeric' | 'phone-pad';
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export const Input = React.forwardRef<View, InputProps>(
  (
    {
      value,
      onChangeText,
      placeholder,
      secureTextEntry = false,
      disabled = false,
      keyboardType = 'default',
      style,
      testID,
    },
    ref
  ) => (
    <View
      ref={ref}
      style={[
        {
          borderWidth: 1,
          borderColor: '#E0E0E0',
          borderRadius: 8,
          paddingHorizontal: 12,
          paddingVertical: 10,
          backgroundColor: disabled ? '#F5F5F5' : '#FFFFFF',
          fontSize: 16,
        },
        style,
      ] as any}
      testID={testID}
    >
      <input
        value={value}
        onChange={(e) => onChangeText?.(e.currentTarget.value)}
        placeholder={placeholder}
        type={secureTextEntry ? 'password' : keyboardType === 'email-address' ? 'email' : 'text'}
        disabled={disabled}
        style={{ border: 'none', fontSize: 16, width: '100%' }}
      />
    </View>
  )
);

Input.displayName = 'Input';
