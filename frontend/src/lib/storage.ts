import type { InternalUser, ExternalUser } from './types';

export type Portal = 'internal' | 'external';

const KEYS = {
  internal: { token: 'bpm_internal_token', user: 'bpm_internal_user' },
  external: { token: 'bpm_external_token', user: 'bpm_external_user' },
} as const;

const isBrowser = () => typeof window !== 'undefined';

export function getToken(portal: Portal): string | null {
  if (!isBrowser()) return null;
  return window.localStorage.getItem(KEYS[portal].token);
}

export function setToken(portal: Portal, token: string): void {
  if (!isBrowser()) return;
  window.localStorage.setItem(KEYS[portal].token, token);
}

export function clearToken(portal: Portal): void {
  if (!isBrowser()) return;
  window.localStorage.removeItem(KEYS[portal].token);
  window.localStorage.removeItem(KEYS[portal].user);
}

export function getStoredUser<T = InternalUser | ExternalUser>(portal: Portal): T | null {
  if (!isBrowser()) return null;
  const raw = window.localStorage.getItem(KEYS[portal].user);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function setStoredUser(portal: Portal, user: InternalUser | ExternalUser): void {
  if (!isBrowser()) return;
  window.localStorage.setItem(KEYS[portal].user, JSON.stringify(user));
}
