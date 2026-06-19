'use client';

import ExternoShell from '@/components/ExternoShell';
import TramiteListView from '@/components/TramiteListView';

export default function ExternoTramitesPage() {
  return (
    <ExternoShell>
      <TramiteListView portal="external" title="Mis trámites" detailBase="/externo/tramites" />
    </ExternoShell>
  );
}
