'use client';

import { ReactNode } from 'react';
import RouteGuard from './RouteGuard';
import PortalShell from './PortalShell';

const NAV = [
  { label: 'Dashboard', href: '/interno' },
  { label: 'Bandeja', href: '/interno/tramites' },
  { label: 'Nuevo trámite', href: '/interno/tramites/nuevo' },
  { label: 'Tipos', href: '/interno/config/tipos' },
  { label: 'Áreas', href: '/interno/config/areas' },
];

export default function InternoShell({ children }: { children: ReactNode }) {
  return (
    <RouteGuard portal="internal">
      <PortalShell portal="internal" title="BPM · Portal Interno" nav={NAV}>
        {children}
      </PortalShell>
    </RouteGuard>
  );
}
