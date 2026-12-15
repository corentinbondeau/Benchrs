/**
 * @benchrs/data - Push Notifications Setup (Expo)
 */

import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Platform } from 'react-native';

export interface PushNotificationPayload {
  title: string;
  body: string;
  data?: Record<string, any>;
  badge?: number;
  sound?: string;
}

export class NotificationManager {
  private pushToken: string | null = null;

  async initialize(): Promise<void> {
    if (Platform.OS === 'web') {
      console.log('Push notifications not supported on web');
      return;
    }

    // Set notification handler
    Notifications.setNotificationHandler({
      handleNotification: async (notification) => {
        return {
          shouldShowAlert: true,
          shouldPlaySound: true,
          shouldSetBadge: true,
        };
      },
    });

    // Setup channels (Android)
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'default',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#FF231F7C',
      });
    }
  }

  async registerForPushNotifications(): Promise<string | null> {
    if (!Device.isDevice) {
      console.error('Must use physical device for push notifications');
      return null;
    }

    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== 'granted') {
      console.error('Failed to get push notification permissions');
      return null;
    }

    const pushToken = (await Notifications.getExpoPushTokenAsync()).data;
    this.pushToken = pushToken;

    return pushToken;
  }

  async scheduleLocalNotification(
    payload: PushNotificationPayload,
    delaySeconds: number = 1
  ): Promise<string> {
    const notificationId = await Notifications.scheduleNotificationAsync({
      content: {
        title: payload.title,
        body: payload.body,
        badge: payload.badge || 1,
        sound: payload.sound || 'default',
        data: payload.data || {},
      },
      trigger: { seconds: delaySeconds },
    });

    return notificationId;
  }

  async cancelNotification(notificationId: string): Promise<void> {
    await Notifications.dismissNotificationAsync(notificationId);
  }

  async cancelAllNotifications(): Promise<void> {
    await Notifications.dismissAllNotificationsAsync();
  }

  getPushToken(): string | null {
    return this.pushToken;
  }

  /**
   * Register listeners for notifications
   */
  onNotificationReceived(
    callback: (notification: Notifications.Notification) => void
  ) {
    return Notifications.addNotificationReceivedListener(callback);
  }

  onNotificationResponse(
    callback: (response: Notifications.NotificationResponse) => void
  ) {
    return Notifications.addNotificationResponseReceivedListener(callback);
  }
}

// Singleton
let notificationManager: NotificationManager | null = null;

export async function getNotificationManager(): Promise<NotificationManager> {
  if (!notificationManager) {
    notificationManager = new NotificationManager();
    await notificationManager.initialize();
  }
  return notificationManager;
}
