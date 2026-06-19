'use client';

import { Box, CircularProgress, Typography, Alert, Button } from '@mui/material';
import { ReactNode } from 'react';

export function LoadingState({ label = 'Cargando…' }: { label?: string }) {
  return (
    <Box
      sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2, py: 6 }}
      data-testid="loading-state"
    >
      <CircularProgress />
      <Typography color="text.secondary">{label}</Typography>
    </Box>
  );
}

export function EmptyState({
  message = 'No hay datos para mostrar.',
  action,
}: {
  message?: string;
  action?: ReactNode;
}) {
  return (
    <Box sx={{ textAlign: 'center', py: 6 }} data-testid="empty-state">
      <Typography color="text.secondary" gutterBottom>
        {message}
      </Typography>
      {action}
    </Box>
  );
}

export function ErrorState({
  message = 'Ocurrió un error.',
  onRetry,
}: {
  message?: string;
  onRetry?: () => void;
}) {
  return (
    <Alert
      severity="error"
      data-testid="error-state"
      action={
        onRetry ? (
          <Button color="inherit" size="small" onClick={onRetry}>
            Reintentar
          </Button>
        ) : undefined
      }
    >
      {message}
    </Alert>
  );
}
