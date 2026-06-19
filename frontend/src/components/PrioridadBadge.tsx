'use client';

import { Chip } from '@mui/material';
import type { Prioridad } from '@/lib/types';
import { PRIORIDAD_COLORS } from '@/lib/workflow';
import { humanLabel } from '@/lib/format';

export default function PrioridadBadge({
  prioridad,
  size = 'small',
}: {
  prioridad: Prioridad;
  size?: 'small' | 'medium';
}) {
  return (
    <Chip
      label={humanLabel(prioridad)}
      color={PRIORIDAD_COLORS[prioridad] ?? 'default'}
      size={size}
      variant="outlined"
      data-testid="prioridad-badge"
    />
  );
}
