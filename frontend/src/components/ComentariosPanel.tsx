'use client';

import { useState } from 'react';
import { Box, Typography, Paper, TextField, Button, MenuItem, Stack, Chip } from '@mui/material';
import type { Comentario, Visibilidad } from '@/lib/types';
import type { Portal } from '@/lib/storage';
import { addComentario } from '@/lib/services';
import { formatDate, humanLabel } from '@/lib/format';
import { EmptyState } from './StateViews';
import { useSnackbar } from '@/context/SnackbarContext';
import { HttpError } from '@/lib/apiClient';

interface Props {
  portal: Portal;
  tramiteId: string;
  comentarios: Comentario[];
  onAdded: () => void;
}

export default function ComentariosPanel({ portal, tramiteId, comentarios, onAdded }: Props) {
  const snackbar = useSnackbar();
  const [mensaje, setMensaje] = useState('');
  const [visibilidad, setVisibilidad] = useState<Visibilidad>('TODOS');
  const [submitting, setSubmitting] = useState(false);

  const submit = async () => {
    if (!mensaje.trim()) return;
    setSubmitting(true);
    try {
      await addComentario(
        portal,
        tramiteId,
        mensaje.trim(),
        portal === 'internal' ? visibilidad : undefined,
      );
      setMensaje('');
      snackbar.success('Comentario agregado');
      onAdded();
    } catch (err) {
      snackbar.error(err instanceof HttpError ? err.message : 'Error al comentar');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Box data-testid="comentarios-panel">
      {comentarios.length === 0 ? (
        <EmptyState message="Sin comentarios." />
      ) : (
        <Stack spacing={1.5} sx={{ mb: 2 }}>
          {comentarios.map((c) => (
            <Paper key={c.id} variant="outlined" sx={{ p: 1.5 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                <Chip label={humanLabel(c.autorTipo)} size="small" />
                <Chip label={c.visibilidad} size="small" variant="outlined" color="info" />
                <Typography variant="caption" color="text.secondary">
                  {formatDate(c.fecha)}
                </Typography>
              </Box>
              <Typography variant="body2">{c.mensaje}</Typography>
            </Paper>
          ))}
        </Stack>
      )}

      <Stack spacing={1}>
        <TextField
          fullWidth
          multiline
          minRows={2}
          label="Nuevo comentario"
          value={mensaje}
          onChange={(e) => setMensaje(e.target.value)}
          inputProps={{ 'data-testid': 'comentario-input' }}
        />
        <Stack direction="row" spacing={1} alignItems="center">
          {portal === 'internal' && (
            <TextField
              select
              size="small"
              label="Visibilidad"
              value={visibilidad}
              onChange={(e) => setVisibilidad(e.target.value as Visibilidad)}
              sx={{ minWidth: 160 }}
              data-testid="visibilidad-select"
            >
              <MenuItem value="INTERNA">Interna</MenuItem>
              <MenuItem value="EXTERNA">Externa</MenuItem>
              <MenuItem value="TODOS">Todos</MenuItem>
            </TextField>
          )}
          <Button
            variant="contained"
            onClick={submit}
            disabled={submitting || !mensaje.trim()}
            data-testid="comentario-submit"
          >
            Comentar
          </Button>
        </Stack>
      </Stack>
    </Box>
  );
}
