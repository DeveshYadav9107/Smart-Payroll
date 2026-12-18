import * as Haptics from 'expo-haptics';

export const triggerLight = () => {
  try {
    Promise.resolve(Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)).catch(() => {});
  } catch {
    // ignore on unsupported environments
  }
};

export const triggerSuccess = () => {
  try {
    Promise.resolve(
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
    ).catch(() => {});
  } catch {
    // ignore on unsupported environments
  }
};

export const triggerWarning = () => {
  try {
    Promise.resolve(
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning)
    ).catch(() => {});
  } catch {
    // ignore on unsupported environments
  }
};
