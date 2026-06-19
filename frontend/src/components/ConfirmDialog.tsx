'use client';

import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
  Button,
  TextField,
} from '@mui/material';

export interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message?: string;
  confirmLabel?: string;
  confirmColor?: 'primary' | 'error' | 'success' | 'warning' | 'info' | 'secondary';
  /** Show a comment field. */
  withComment?: boolean;
  /** Require a non-empty comment to enable confirm. */
  commentRequired?: boolean;
  commentLabel?: string;
  loading?: boolean;
  onCancel: () => void;
  onConfirm: (comment: string) => void;
}

export default function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Confirmar',
  confirmColor = 'primary',
  withComment = false,
  commentRequired = false,
  commentLabel = 'Comentario',
  loading = false,
  onCancel,
  onConfirm,
}: ConfirmDialogProps) {
  const [comment, setComment] = useState('');

  useEffect(() => {
    if (open) setComment('');
  }, [open]);

  const disabled = loading || (withComment && commentRequired && comment.trim() === '');

  return (
    <Dialog open={open} onClose={loading ? undefined : onCancel} fullWidth maxWidth="sm">
      <DialogTitle>{title}</DialogTitle>
      <DialogContent>
        {message && <DialogContentText sx={{ mb: 2 }}>{message}</DialogContentText>}
        {withComment && (
          <TextField
            autoFocus
            fullWidth
            multiline
            minRows={3}
            label={commentLabel + (commentRequired ? ' *' : '')}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            inputProps={{ 'data-testid': 'confirm-comment' }}
          />
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onCancel} disabled={loading}>
          Cancelar
        </Button>
        <Button
          onClick={() => onConfirm(comment)}
          color={confirmColor}
          variant="contained"
          disabled={disabled}
          data-testid="confirm-button"
        >
          {confirmLabel}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
