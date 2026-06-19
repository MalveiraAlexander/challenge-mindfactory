'use client';

import { useState } from 'react';
import {
  Box,
  Button,
  Stack,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  MenuItem,
} from '@mui/material';
import type { Tramite, Area, EstadoTramite } from '@/lib/types';
import { actionsForEstado, type WorkflowActionDef } from '@/lib/workflow';
import ConfirmDialog from './ConfirmDialog';

interface Props {
  portal: 'internal' | 'external';
  tramite: Tramite;
  areas?: Area[];
  /** map of usuario id -> nombre for the asignar action (optional). */
  usuariosAsignables?: { id: string; nombre: string }[];
  onAction: (def: WorkflowActionDef, body: Record<string, unknown>) => Promise<void>;
}

export default function WorkflowActions({
  portal,
  tramite,
  areas = [],
  usuariosAsignables = [],
  onAction,
}: Props) {
  const defs = actionsForEstado(portal, tramite.estado as EstadoTramite);
  const [confirm, setConfirm] = useState<WorkflowActionDef | null>(null);
  const [extra, setExtra] = useState<WorkflowActionDef | null>(null);
  const [extraValue, setExtraValue] = useState('');
  const [extraComment, setExtraComment] = useState('');
  const [loading, setLoading] = useState(false);

  if (defs.length === 0) {
    return null;
  }

  const handleClick = (def: WorkflowActionDef) => {
    if (def.extraField) {
      setExtraValue('');
      setExtraComment('');
      setExtra(def);
    } else {
      setConfirm(def);
    }
  };

  const runConfirm = async (comment: string) => {
    if (!confirm) return;
    setLoading(true);
    try {
      const body: Record<string, unknown> = {};
      if (comment.trim()) body.comentario = comment.trim();
      await onAction(confirm, body);
      setConfirm(null);
    } finally {
      setLoading(false);
    }
  };

  const runExtra = async () => {
    if (!extra || !extra.extraField) return;
    setLoading(true);
    try {
      const body: Record<string, unknown> = { [extra.extraField]: extraValue };
      if (extraComment.trim()) body.comentario = extraComment.trim();
      await onAction(extra, body);
      setExtra(null);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box data-testid="workflow-actions">
      <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
        {defs.map((def) => (
          <Button
            key={def.action}
            variant="contained"
            color={def.color}
            size="small"
            onClick={() => handleClick(def)}
            data-testid={`action-${def.action}`}
          >
            {def.label}
          </Button>
        ))}
      </Stack>

      <ConfirmDialog
        open={!!confirm}
        title={confirm ? `${confirm.label}` : ''}
        message={`¿Confirmás la acción "${confirm?.label}" sobre el trámite ${tramite.numero}?`}
        confirmLabel={confirm?.label}
        confirmColor={confirm?.color}
        withComment
        commentRequired={confirm?.requiresComment}
        loading={loading}
        onCancel={() => setConfirm(null)}
        onConfirm={runConfirm}
      />

      <Dialog
        open={!!extra}
        onClose={loading ? undefined : () => setExtra(null)}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle>{extra?.label}</DialogTitle>
        <DialogContent>
          {extra?.extraField === 'areaDestinoId' && (
            <TextField
              select
              fullWidth
              margin="normal"
              label="Área destino"
              value={extraValue}
              onChange={(e) => setExtraValue(e.target.value)}
              data-testid="extra-area"
            >
              {areas.map((a) => (
                <MenuItem key={a.id} value={a.id}>
                  {a.nombre}
                </MenuItem>
              ))}
            </TextField>
          )}
          {extra?.extraField === 'usuarioAsignadoId' && (
            <TextField
              select={usuariosAsignables.length > 0}
              fullWidth
              margin="normal"
              label="Usuario asignado (id)"
              value={extraValue}
              onChange={(e) => setExtraValue(e.target.value)}
              data-testid="extra-usuario"
            >
              {usuariosAsignables.map((u) => (
                <MenuItem key={u.id} value={u.id}>
                  {u.nombre}
                </MenuItem>
              ))}
            </TextField>
          )}
          <TextField
            fullWidth
            multiline
            minRows={2}
            margin="normal"
            label="Comentario (opcional)"
            value={extraComment}
            onChange={(e) => setExtraComment(e.target.value)}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setExtra(null)} disabled={loading}>
            Cancelar
          </Button>
          <Button
            variant="contained"
            color={extra?.color}
            onClick={runExtra}
            disabled={loading || !extraValue}
            data-testid="extra-confirm"
          >
            {extra?.label}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
