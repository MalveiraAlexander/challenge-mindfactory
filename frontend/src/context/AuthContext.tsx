'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  ReactNode,
} from 'react';
import { useRouter } from 'next/navigation';
import type { InternalUser, ExternalUser } from '@/lib/types';
import { getToken, setToken, clearToken, getStoredUser, setStoredUser } from '@/lib/storage';
import { setUnauthorizedHandler } from '@/lib/apiClient';

interface AuthContextValue {
  internalUser: InternalUser | null;
  externalUser: ExternalUser | null;
  hydrated: boolean;
  loginInternal: (token: string, user: InternalUser) => void;
  loginExternal: (token: string, user: ExternalUser) => void;
  logoutInternal: () => void;
  logoutExternal: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [internalUser, setInternalUser] = useState<InternalUser | null>(null);
  const [externalUser, setExternalUser] = useState<ExternalUser | null>(null);
  const [hydrated, setHydrated] = useState(false);

  // Hydrate sessions from localStorage on mount.
  useEffect(() => {
    if (getToken('internal')) {
      setInternalUser(getStoredUser<InternalUser>('internal'));
    }
    if (getToken('external')) {
      setExternalUser(getStoredUser<ExternalUser>('external'));
    }
    setHydrated(true);
  }, []);

  const logoutInternal = useCallback(() => {
    clearToken('internal');
    setInternalUser(null);
  }, []);

  const logoutExternal = useCallback(() => {
    clearToken('external');
    setExternalUser(null);
  }, []);

  // Central 401 handling: clear session + redirect to the right login.
  useEffect(() => {
    setUnauthorizedHandler((portal) => {
      if (portal === 'internal') {
        setInternalUser(null);
        router.push('/interno/login');
      } else {
        setExternalUser(null);
        router.push('/externo/login');
      }
    });
  }, [router]);

  const loginInternal = useCallback((token: string, user: InternalUser) => {
    setToken('internal', token);
    setStoredUser('internal', user);
    setInternalUser(user);
  }, []);

  const loginExternal = useCallback((token: string, user: ExternalUser) => {
    setToken('external', token);
    setStoredUser('external', user);
    setExternalUser(user);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      internalUser,
      externalUser,
      hydrated,
      loginInternal,
      loginExternal,
      logoutInternal,
      logoutExternal,
    }),
    [
      internalUser,
      externalUser,
      hydrated,
      loginInternal,
      loginExternal,
      logoutInternal,
      logoutExternal,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
