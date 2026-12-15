/**
 * @benchrs/data - Push Notifications Setup (Expo) - Stub for Web
 */

let Notifications: any = null;
let Device: any = null;
let Platform: any = null;

try {
  Notifications = require('expo-notifications');
  Device = require('expo-device');
  const RN = require('react-native');
  Platform = RN.Platform || { OS: 'web' };
} catch (e) {
  // Notifications not available in this environment
  Notifications = { 
    setNotificationHandler: () => {}, 
    setNotificationChannelAsync: async () => {},
    getPermissionsAsync: async () => ({ status: 'denied' }),
    requestPermissionsAsync: async () => ({ status: 'denied' }),
    getExpoPushTokenAsync: async () => ({ data: null }),
    scheduleNotificationAsync: async () => null,
    dismissNotificationAsync: async () => {},
    dismissAllNotificationsAsync: async () => {},
    addNotificationReceivedListener: () => null,
    addNotificationResponseReceivedListener: () => null,
  };
  Device = { isDevice: false };
  Platform = { OS: 'web' };
}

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
    if (Platform?.OS === 'web') {
      console.log('Push notifications not supported on web');
      return;
    }

    try {
      Notifications?.setNotificationHandler?.({
        handleNotification: async (notification: any) => ({
          shouldShowAlert: true,
          shouldPlaySound: true,
          shouldSetBadge: true,
        }),
      });

      if (Platform?.OS === 'android') {
        await Notifications?.setNotificationChannelAsync?.('default', {
          name: 'default',
          importance: Notifications?.AndroidImportance?.MAX,
          vibrationPattern: [0, 250, 250, 250],
          lightColor: '#FF231F7C',
        });
      }
    } catch (e) {
      console.warn('Failed to initialize notifications', e);
    }
  }

  async registerForPushNotifications(): Promise<string | null> {
    if (!Device?.isDevice) {
      console.error('Must use physical device for push notifications');
      return null;
    }

    try {
      const { status: existingStatus } = await Notifications?.getPermissionsAsync?.();
      let finalStatus = existingStatus;

      if (existingStatus !== 'granted') {
        const { status } = await Notifications?.requestPermissionsAsync?.();
        finalStatus = status;
      }

      if (finalStatus !== 'granted') {
        console.error('Failed to get push notification permissions');
        return null;
      }

      const pushToken = (await Notifications?.getExpoPushTokenAsync?.())?.data;
      this.pushToken = pushToken;
      return pushToken;
    } catch (e) {
      console.error('Failed to register for push notifications', e);
      return null;
    }
  }

  async scheduleLocalNotification(
    payload: PushNotificationPayload,
    delaySeconds: number = 1
  ): Promise<string | null> {
    try {
      const notificationId = await Notifications?.scheduleNotificationAsync?.({
        content: {
          title: payload.title,
          body: payload.body,
          badge: payload.badge || 1,
          sound: payload.sound || 'default',
          data: payload.data || {},
        },
        trigger: { seconds: delaySeconds },
      });
      return notificationId || null;
    } catch (e) {
      console.error('Failed to schedule notification', e);
      return null;
    }
  }

  async cancelNotification(notificationId: string): Promise<void> {
    try {
      await Notifications?.dismissNotificationAsync?.(notificationId);
    } catch (e) {
      console.warn('Failed to cancel notification', e);
    }
  }

  async cancelAllNotifications(): Promise<void> {
    try {
      await Notifications?.dismissAllNotificationsAsync?.();
    } catch (e) {
      console.warn('Failed to cancel all notifications', e);
    }
  }

  getPushToken(): string | null {
    return this.pushToken;
  }

  onNotificationReceived(callback: (notification: any) => void) {
    return Notifications?.addNotificationReceivedListener?.(callback);
  }

  onNotificationResponse(callback: (response: any) => void) {
    return Notifications?.addNotificationResponseReceivedListener?.(callback);
  }
}

let notificationManager: NotificationManager | null = null;

export async function getNotificationManager(): Promise<NotificationManager> {
  if (!notificationManager) {
    notificationManager = new NotificationManager();
    await notificationManager.initialize();
  }
  return notificationManager;
}
