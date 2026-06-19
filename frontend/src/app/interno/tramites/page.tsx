'use client';

import InternoShell from '@/components/InternoShell';
import TramiteListView from '@/components/TramiteListView';

export default function BandejaPage() {
  return (
    <InternoShell>
      <TramiteListView
        portal="internal"
        title="Bandeja de trámites"
        detailBase="/interno/tramites"
      />
    </InternoShell>
  );
}
