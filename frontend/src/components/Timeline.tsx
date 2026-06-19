'use client';

import { Box, Typography, Paper, Chip } from '@mui/material';
import type { Movimiento } from '@/lib/types';
import { formatDate, humanLabel } from '@/lib/format';
import { EmptyState } from './StateViews';

/**
 * Visual vertical timeline of trámite movimientos.
 */
export default function Timeline({ movimientos }: { movimientos: Movimiento[] }) {
  if (!movimientos || movimientos.length === 0) {
    return <EmptyState message="Sin movimientos registrados." />;
  }

  return (
    <Box data-testid="timeline" sx={{ position: 'relative', pl: 3 }}>
      <Box
        sx={{
          position: 'absolute',
          left: 8,
          top: 8,
          bottom: 8,
          width: 2,
          bgcolor: 'divider',
        }}
      />
      {movimientos.map((m) => (
        <Box key={m.id} sx={{ position: 'relative', mb: 3 }} data-testid="timeline-item">
          <Box
            sx={{
              position: 'absolute',
              left: -22,
              top: 6,
              width: 14,
              height: 14,
              borderRadius: '50%',
              bgcolor: 'primary.main',
              border: '2px solid white',
              boxShadow: 1,
            }}
          />
          <Paper variant="outlined" sx={{ p: 1.5 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap', mb: 0.5 }}>
              <Chip label={humanLabel(m.accion)} size="small" color="primary" variant="outlined" />
              <Typography variant="caption" color="text.secondary">
                {formatDate(m.fecha)}
              </Typography>
            </Box>
            <Typography variant="body2">
              {m.estadoAnterior ? `${humanLabel(m.estadoAnterior)} → ` : ''}
              <strong>{humanLabel(m.estadoNuevo)}</strong>
            </Typography>
            {(m.areaAnteriorNombre || m.areaNuevaNombre) && (
              <Typography variant="caption" color="text.secondary" display="block">
                Área: {m.areaAnteriorNombre ?? '—'} → {m.areaNuevaNombre ?? '—'}
              </Typography>
            )}
            {m.comentario && (
              <Typography variant="body2" sx={{ mt: 0.5, fontStyle: 'italic' }}>
                “{m.comentario}”
              </Typography>
            )}
            <Typography variant="caption" color="text.secondary">
              Por: {humanLabel(m.usuarioTipo)}
            </Typography>
          </Paper>
        </Box>
      ))}
    </Box>
  );
}
