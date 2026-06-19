'use client';

import ExternoShell from '@/components/ExternoShell';
import CrearTramiteForm from '@/components/CrearTramiteForm';

export default function ExternoNuevoTramitePage() {
  return (
    <ExternoShell>
      <CrearTramiteForm
        portal="external"
        origenes={['EXTERNO_INTERNO']}
        onlyExternalStart
        successBase="/externo/tramites"
      />
    </ExternoShell>
  );
}
