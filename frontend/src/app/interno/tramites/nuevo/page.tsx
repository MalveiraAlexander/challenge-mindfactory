'use client';

import InternoShell from '@/components/InternoShell';
import CrearTramiteForm from '@/components/CrearTramiteForm';

export default function InternoNuevoTramitePage() {
  return (
    <InternoShell>
      <CrearTramiteForm
        portal="internal"
        origenes={['INTERNO_INTERNO', 'INTERNO_EXTERNO']}
        successBase="/interno/tramites"
      />
    </InternoShell>
  );
}
