'use client';

import { useState } from 'react';
import {
  Box,
  Typography,
  Paper,
  Button,
  Stack,
  Chip,
  IconButton,
  MenuItem,
  TextField,
} from '@mui/material';
import DownloadIcon from '@mui/icons-material/Download';
import UploadFileIcon from '@mui/icons-material/UploadFile';
import type { Documento, Visibilidad } from '@/lib/types';
import type { Portal } from '@/lib/storage';
import { uploadDocumento, downloadDocumento } from '@/lib/services';
import { formatDate, formatBytes, fileToBase64, humanLabel } from '@/lib/format';
import { EmptyState } from './StateViews';
import { useSnackbar } from '@/context/SnackbarContext';
import { HttpError } from '@/lib/apiClient';

interface Props {
  portal: Portal;
  tramiteId: string;
  documentos: Documento[];
  onChanged: () => void;
}

export default function DocumentosPanel({ portal, tramiteId, documentos, onChanged }: Props) {
  const snackbar = useSnackbar();
  const [uploading, setUploading] = useState(false);
  const [visibilidad, setVisibilidad] = useState<Visibilidad>('TODOS');

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploading(true);
    try {
      const contentBase64 = await fileToBase64(file);
      await uploadDocumento(portal, tramiteId, {
        nombreArchivo: file.name,
        mimeType: file.type || 'application/octet-stream',
        contentBase64,
        visibilidad: portal === 'internal' ? visibilidad : undefined,
      });
      snackbar.success('Documento subido');
      onChanged();
    } catch (err) {
      snackbar.error(err instanceof HttpError ? err.message : 'Error al subir documento');
    } finally {
      setUploading(false);
    }
  };

  const handleDownload = async (doc: Documento) => {
    try {
      const blob = await downloadDocumento(portal, tramiteId, doc.id);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = doc.nombreArchivo;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      snackbar.error(err instanceof HttpError ? err.message : 'Error al descargar');
    }
  };

  return (
    <Box data-testid="documentos-panel">
      {documentos.length === 0 ? (
        <EmptyState message="Sin documentos." />
      ) : (
        <Stack spacing={1} sx={{ mb: 2 }}>
          {documentos.map((d) => (
            <Paper
              key={d.id}
              variant="outlined"
              sx={{ p: 1.5, display: 'flex', alignItems: 'center', gap: 1 }}
            >
              <Box sx={{ flexGrow: 1 }}>
                <Typography variant="body2" fontWeight={600}>
                  {d.nombreArchivo}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {d.mimeType} · {formatBytes(d.size)} · {formatDate(d.fechaCarga)}
                </Typography>
              </Box>
              <Chip label={humanLabel(d.visibilidad)} size="small" variant="outlined" />
              <IconButton
                onClick={() => handleDownload(d)}
                aria-label="descargar"
                data-testid="download-doc"
              >
                <DownloadIcon />
              </IconButton>
            </Paper>
          ))}
        </Stack>
      )}

      <Stack direction="row" spacing={1} alignItems="center">
        {portal === 'internal' && (
          <TextField
            select
            size="small"
            label="Visibilidad"
            value={visibilidad}
            onChange={(e) => setVisibilidad(e.target.value as Visibilidad)}
            sx={{ minWidth: 150 }}
          >
            <MenuItem value="INTERNA">Interna</MenuItem>
            <MenuItem value="EXTERNA">Externa</MenuItem>
            <MenuItem value="TODOS">Todos</MenuItem>
          </TextField>
        )}
        <Button
          component="label"
          variant="outlined"
          startIcon={<UploadFileIcon />}
          disabled={uploading}
          data-testid="upload-doc-btn"
        >
          {uploading ? 'Subiendo…' : 'Adjuntar documento'}
          <input type="file" hidden onChange={handleFile} />
        </Button>
      </Stack>
    </Box>
  );
}
