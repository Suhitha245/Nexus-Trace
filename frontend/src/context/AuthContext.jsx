import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  fetchAuthConfig,
  fetchCurrentUser,
  loginUser,
  logoutUser,
} from '../services/authService';
import { setAuthTokens } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authConfig, setAuthConfig] = useState({
    demo_mode: false,
    demo_accounts_enabled: false,
    email_delivery_configured: false,
    demo_accounts: [],
  });

  const refreshUser = useCallback(async () => {
    try {
      const res = await fetchCurrentUser();
      setUser(res.user || null);
      return res.user || null;
    } catch {
      setUser(null);
      return null;
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const [cfg, me] = await Promise.allSettled([
          fetchAuthConfig(),
          fetchCurrentUser(),
        ]);
        if (!mounted) return;
        if (cfg.status === 'fulfilled') setAuthConfig(cfg.value);
        if (me.status === 'fulfilled') setUser(me.value.user || null);
        else setUser(null);
      } finally {
        if (mounted) setLoading(false);
      }
    })();

    const onUnauthorized = () => {
      setAuthTokens({ csrf: null, access: null });
      setUser(null);
    };
    window.addEventListener('nexus:unauthorized', onUnauthorized);
    return () => {
      mounted = false;
      window.removeEventListener('nexus:unauthorized', onUnauthorized);
    };
  }, []);

  const signIn = async (credentials) => {
    const res = await loginUser(credentials);
    setUser(res.user);
    return res.user;
  };

  const signOut = async () => {
    await logoutUser();
    setUser(null);
  };

  const hasRole = useCallback(
    (...roles) => Boolean(user && roles.includes(user.role)),
    [user]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        authConfig,
        signIn,
        signOut,
        refreshUser,
        hasRole,
        isAuthenticated: Boolean(user),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
