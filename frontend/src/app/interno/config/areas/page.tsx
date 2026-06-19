'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  Box,
  Typography,
  Button,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  TableContainer,
  Paper,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  FormControlLabel,
  Switch,
  Alert,
} from '@mui/material';
import { useFormik } from 'formik';
import * as Yup from 'yup';
import InternoShell from '@/components/InternoShell';
import { LoadingState, ErrorState } from '@/components/StateViews';
import { listAreas, createArea, updateArea } from '@/lib/services';
import type { Area } from '@/lib/types';
import { HttpError } from '@/lib/apiClient';
import { useSnackbar } from '@/context/SnackbarContext';
import { useAuth } from '@/context/AuthContext';

const schema = Yup.object({
  nombre: Yup.string().required('El nombre es obligatorio'),
  codigo: Yup.string().required('El código es obligatorio'),
  activa: Yup.boolean(),
});

function AreasContent() {
  const snackbar = useSnackbar();
  const { internalUser } = useAuth();
  const isAdmin = internalUser?.rol === 'ADMIN';
  const [areas, setAreas] = useState<Area[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<Area | null>(null);
  const [open, setOpen] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setAreas(await listAreas());
    } catch (err) {
      setError(err instanceof HttpError ? err.message : 'Error al cargar áreas');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const formik = useFormik({
    initialValues: { nombre: '', codigo: '', activa: true },
    validationSchema: schema,
    enableReinitialize: true,
    onSubmit: async (values, helpers) => {
      try {
        if (editing) {
          await updateArea(editing.id, values);
          snackbar.success('Área actualizada');
        } else {
          await createArea(values);
          snackbar.success('Área creada');
        }
        setOpen(false);
        setEditing(null);
        await load();
      } catch (err) {
        if (err instanceof HttpError) {
          if (err.fieldErrors) {
            Object.entries(err.fieldErrors).forEach(([k, v]) =>
              helpers.setFieldError(k, String(v)),
            );
          }
          snackbar.error(err.message);
        }
      }
    },
  });

  const openCreate = () => {
    setEditing(null);
    formik.resetForm({ values: { nombre: '', codigo: '', activa: true } });
    setOpen(true);
  };
  const openEdit = (a: Area) => {
    setEditing(a);
    formik.resetForm({ values: { nombre: a.nombre, codigo: a.codigo, activa: a.activa } });
    setOpen(true);
  };

  if (loading) return <LoadingState />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
        <Typography variant="h4" fontWeight={700}>
          Áreas
        </Typography>
        {isAdmin && (
          <Button variant="contained" onClick={openCreate} data-testid="new-area">
            Nueva área
          </Button>
        )}
      </Box>
      {!isAdmin && (
        <Alert severity="info" sx={{ mb: 2 }}>
          Solo lectura. Se requiere rol ADMIN para crear o editar áreas.
        </Alert>
      )}
      <TableContainer component={Paper} variant="outlined">
        <Table size="small">
          <TableHead>
            <TableRow sx={{ '& th': { fontWeight: 700 } }}>
              <TableCell>Nombre</TableCell>
              <TableCell>Código</TableCell>
              <TableCell>Estado</TableCell>
              <TableCell align="right">Acciones</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {areas.map((a) => (
              <TableRow key={a.id} hover>
                <TableCell>{a.nombre}</TableCell>
                <TableCell>{a.codigo}</TableCell>
                <TableCell>
                  <Chip
                    label={a.activa ? 'Activa' : 'Inactiva'}
                    color={a.activa ? 'success' : 'default'}
                    size="small"
                  />
                </TableCell>
                <TableCell align="right">
                  {isAdmin && (
                    <Button size="small" onClick={() => openEdit(a)}>
                      Editar
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      <Dialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="sm">
        <form onSubmit={formik.handleSubmit}>
          <DialogTitle>{editing ? 'Editar área' : 'Nueva área'}</DialogTitle>
          <DialogContent>
            <TextField
              fullWidth
              margin="normal"
              name="nombre"
              label="Nombre"
              value={formik.values.nombre}
              onChange={formik.handleChange}
              error={formik.touched.nombre && Boolean(formik.errors.nombre)}
              helperText={formik.touched.nombre && formik.errors.nombre}
            />
            <TextField
              fullWidth
              margin="normal"
              name="codigo"
              label="Código"
              value={formik.values.codigo}
              onChange={formik.handleChange}
              error={formik.touched.codigo && Boolean(formik.errors.codigo)}
              helperText={formik.touched.codigo && formik.errors.codigo}
            />
            <FormControlLabel
              control={
                <Switch
                  name="activa"
                  checked={formik.values.activa}
                  onChange={formik.handleChange}
                />
              }
              label="Activa"
            />
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setOpen(false)}>Cancelar</Button>
            <Button type="submit" variant="contained" disabled={formik.isSubmitting}>
              Guardar
            </Button>
          </DialogActions>
        </form>
      </Dialog>
    </Box>
  );
}

export default function ConfigAreasPage() {
  return (
    <InternoShell>
      <AreasContent />
    </InternoShell>
  );
}
