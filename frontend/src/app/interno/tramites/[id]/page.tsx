'use client';

import { use } from 'react';
import InternoShell from '@/components/InternoShell';
import TramiteDetailView from '@/components/TramiteDetailView';

export default function InternoTramiteDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return (
    <InternoShell>
      <TramiteDetailView portal="internal" tramiteId={id} backHref="/interno/tramites" />
    </InternoShell>
  );
}
