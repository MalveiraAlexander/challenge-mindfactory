'use client';

import { Chip } from '@mui/material';
import type { EstadoTramite } from '@/lib/types';
import { ESTADO_COLORS } from '@/lib/workflow';
import { humanLabel } from '@/lib/format';

export default function EstadoBadge({
  estado,
  size = 'small',
}: {
  estado: EstadoTramite;
  size?: 'small' | 'medium';
}) {
  return (
    <Chip
      label={humanLabel(estado)}
      color={ESTADO_COLORS[estado] ?? 'default'}
      size={size}
      variant="filled"
      data-testid="estado-badge"
    />
  );
}
