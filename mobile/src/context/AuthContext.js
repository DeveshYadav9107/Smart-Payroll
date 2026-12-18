import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  clearMemoryAccessToken,
  isApiConfigured,
  performTokenRefresh,
  registerAuthHandlers,
  setMemoryAccessToken,
} from '../api/apiClient';
import { authApi } from '../api/authApi';
import { registerForPushNotificationsAsync } from '../utils/notifications';
import {
  clearDeviceToken,
  clearTokens,
  getAccessToken,
  getDeviceToken,
  getRefreshToken,
  saveDeviceToken,
  saveTokens,
} from '../utils/tokenStorage';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const applySession = useCallback(async ({ accessToken, refreshToken, user: nextUser }) => {
    if (accessToken) {
      setMemoryAccessToken(accessToken);
    }
    await saveTokens({ accessToken, refreshToken });
    if (nextUser) {
      setUser(nextUser);
    }
  }, []);

  const syncPushDeviceToken = useCallback(async () => {
    try {
      const reg = await registerForPushNotificationsAsync();
      if (reg?.fcmToken && reg?.platform) {
        await saveDeviceToken(reg.fcmToken);
        await authApi.registerDeviceToken({
          fcmToken: reg.fcmToken,
          platform: reg.platform,
        });
      }
    } catch {
      // Non-fatal push registration fallback
    }
  }, []);

  const clearSession = useCallback(async () => {
    clearMemoryAccessToken();
    await clearTokens();
    setUser(null);
  }, []);

  useEffect(() => {
    registerAuthHandlers({
      onTokenRefreshed: (sessionData) => {
        if (sessionData?.user) {
          setUser(sessionData.user);
        }
      },
      onAuthFailure: () => {
        clearMemoryAccessToken();
        setUser(null);
      },
    });
  }, []);

  useEffect(() => {
    let active = true;

    async function restoreSession() {
      try {
        if (!isApiConfigured()) {
          return;
        }

        const [storedAccess, storedRefresh] = await Promise.all([
          getAccessToken(),
          getRefreshToken(),
        ]);

        if (!storedAccess && !storedRefresh) {
          return;
        }

        if (storedAccess) {
          setMemoryAccessToken(storedAccess);
          try {
            const meRes = await authApi.getMe();
            if (active && meRes?.data?.user) {
              setUser(meRes.data.user);
              syncPushDeviceToken();
              return;
            }
          } catch {
            // Fall back to explicit refresh below if needed
          }
        }

        if (storedRefresh) {
          const refreshed = await performTokenRefresh();
          if (active && refreshed?.user) {
            setUser(refreshed.user);
            syncPushDeviceToken();
            return;
          }
        }

        await clearSession();
      } catch {
        if (active) {
          await clearSession();
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    restoreSession();
    return () => {
      active = false;
    };
  }, [clearSession, syncPushDeviceToken]);

  const login = useCallback(
    async (identifier, password) => {
      const res = await authApi.login({ identifier, password });
      const sessionData = res?.data || {};
      await applySession(sessionData);
      syncPushDeviceToken();
      return sessionData.user || null;
    },
    [applySession, syncPushDeviceToken]
  );

  const logout = useCallback(async () => {
    try {
      const [refreshToken, fcmToken] = await Promise.all([
        getRefreshToken(),
        getDeviceToken(),
      ]);

      if (fcmToken) {
        await authApi.removeDeviceToken(fcmToken).catch(() => {});
        await clearDeviceToken();
      }
      await authApi.logout(refreshToken).catch(() => {});
    } finally {
      await clearSession();
    }
  }, [clearSession]);

  const refreshProfile = useCallback(async () => {
    const res = await authApi.getMe();
    if (res?.data?.user) {
      setUser(res.data.user);
    }
    return res?.data?.user || null;
  }, []);

  const value = useMemo(
    () => ({
      user,
      role: user?.role || null,
      loading,
      isAuthenticated: Boolean(user),
      login,
      logout,
      refreshProfile,
    }),
    [user, loading, login, logout, refreshProfile]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
