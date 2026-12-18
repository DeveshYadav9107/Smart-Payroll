import { Platform } from 'react-native';
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';

try {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
} catch {
  // Ignore handler initialization warnings in restricted runtimes
}

/**
 * Safely registers the physical device for push notifications.
 * Never throws in Expo Go when Firebase google-services.json or EAS projectId
 * is not yet configured; activates cleanly once configured in EAS builds.
 */
export async function registerForPushNotificationsAsync() {
  try {
    if (!Device.isDevice) {
      return null;
    }

    if (Platform.OS !== 'android' && Platform.OS !== 'ios') {
      return null;
    }

    if (Platform.OS === 'android') {
      try {
        await Notifications.setNotificationChannelAsync('default', {
          name: 'Default',
          importance: Notifications.AndroidImportance.MAX,
          vibrationPattern: [0, 250, 250, 250],
          lightColor: '#C89B3C',
        });
      } catch {
        // Channel setup may fail gracefully in unsupported environments
      }
    }

    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== 'granted') {
      return null;
    }

    const projectId =
      Constants?.expoConfig?.extra?.eas?.projectId ||
      Constants?.easConfig?.projectId ||
      null;

    if (projectId) {
      const tokenRes = await Notifications.getExpoPushTokenAsync({ projectId });
      if (tokenRes?.data) {
        return {
          fcmToken: String(tokenRes.data),
          platform: Platform.OS,
        };
      }
    }

    try {
      const deviceRes = await Notifications.getDevicePushTokenAsync();
      if (deviceRes?.data) {
        return {
          fcmToken: String(deviceRes.data),
          platform: Platform.OS,
        };
      }
    } catch {
      // Expected in Expo Go before Firebase / APNs native build setup
    }

    return null;
  } catch {
    return null;
  }
}
