import * as SecureStore from 'expo-secure-store';

const ACCESS_TOKEN_KEY = 'rms_erp_access_token';
const REFRESH_TOKEN_KEY = 'rms_erp_refresh_token';
const DEVICE_TOKEN_KEY = 'rms_erp_device_token';

export async function saveTokens({ accessToken, refreshToken }) {
  const ops = [];
  if (accessToken) {
    ops.push(SecureStore.setItemAsync(ACCESS_TOKEN_KEY, String(accessToken)));
  }
  if (refreshToken) {
    ops.push(SecureStore.setItemAsync(REFRESH_TOKEN_KEY, String(refreshToken)));
  }
  await Promise.all(ops);
}

export async function getAccessToken() {
  try {
    return await SecureStore.getItemAsync(ACCESS_TOKEN_KEY);
  } catch {
    return null;
  }
}

export async function getRefreshToken() {
  try {
    return await SecureStore.getItemAsync(REFRESH_TOKEN_KEY);
  } catch {
    return null;
  }
}

export async function clearTokens() {
  await Promise.allSettled([
    SecureStore.deleteItemAsync(ACCESS_TOKEN_KEY),
    SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY),
  ]);
}

export async function saveDeviceToken(fcmToken) {
  if (!fcmToken) return;
  try {
    await SecureStore.setItemAsync(DEVICE_TOKEN_KEY, String(fcmToken));
  } catch {
    // Ignore non-fatal storage errors for push token caching
  }
}

export async function getDeviceToken() {
  try {
    return await SecureStore.getItemAsync(DEVICE_TOKEN_KEY);
  } catch {
    return null;
  }
}

export async function clearDeviceToken() {
  try {
    await SecureStore.deleteItemAsync(DEVICE_TOKEN_KEY);
  } catch {
    // Ignore cleanup errors
  }
}
