import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authApi } from '../api/authApi.js';
import {
  clearAccessToken,
  registerAuthHandlers,
  setAccessToken,
} from '../api/axiosClient.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const setSession = useCallback((sessionData) => {
    if (sessionData?.accessToken) {
      setAccessToken(sessionData.accessToken);
    }
    setUser(sessionData?.user || null);
  }, []);

  const clearSession = useCallback(() => {
    clearAccessToken();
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
        clearSession();
      },
    });
  }, [clearSession]);

  useEffect(() => {
    let active = true;

    async function restoreSession() {
      try {
        const res = await authApi.refreshSession();
        if (active && res?.data?.accessToken && res?.data?.user) {
          setSession(res.data);
        }
      } catch (_err) {
        if (active) {
          clearSession();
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
  }, [clearSession, setSession]);

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } catch (_err) {
      // Clear local in-memory state even if server session already expired.
    } finally {
      clearSession();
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
      loading,
      isAuthenticated: Boolean(user),
      setSession,
      clearSession,
      logout,
      refreshProfile,
    }),
    [user, loading, setSession, clearSession, logout, refreshProfile]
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
