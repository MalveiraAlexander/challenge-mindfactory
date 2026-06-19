'use client';

import { ReactNode, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { LoadingState } from './StateViews';

/**
 * Client-side route guard. Redirects to the relevant portal login when the
 * required session is missing. Internal routes are unreachable without an
 * internal session and external routes without an external session.
 */
export default function RouteGuard({
  portal,
  children,
}: {
  portal: 'internal' | 'external';
  children: ReactNode;
}) {
  const router = useRouter();
  const { internalUser, externalUser, hydrated } = useAuth();
  const user = portal === 'internal' ? internalUser : externalUser;
  const loginPath = portal === 'internal' ? '/interno/login' : '/externo/login';

  useEffect(() => {
    if (hydrated && !user) {
      router.replace(loginPath);
    }
  }, [hydrated, user, router, loginPath]);

  if (!hydrated) return <LoadingState label="Verificando sesión…" />;
  if (!user) return <LoadingState label="Redirigiendo…" />;

  return <>{children}</>;
}
