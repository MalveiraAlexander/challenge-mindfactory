'use client';

import { use } from 'react';
import ExternoShell from '@/components/ExternoShell';
import TramiteDetailView from '@/components/TramiteDetailView';

export default function ExternoTramiteDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return (
    <ExternoShell>
      <TramiteDetailView portal="external" tramiteId={id} backHref="/externo/tramites" />
    </ExternoShell>
  );
}
