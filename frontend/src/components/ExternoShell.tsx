'use client';

import { ReactNode } from 'react';
import RouteGuard from './RouteGuard';
import PortalShell from './PortalShell';

const NAV = [
  { label: 'Mis trámites', href: '/externo/tramites' },
  { label: 'Nuevo trámite', href: '/externo/tramites/nuevo' },
];

export default function ExternoShell({ children }: { children: ReactNode }) {
  return (
    <RouteGuard portal="external">
      <PortalShell portal="external" title="BPM · Portal Externo" nav={NAV}>
        {children}
      </PortalShell>
    </RouteGuard>
  );
}
