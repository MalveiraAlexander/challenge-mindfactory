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
  MenuItem,
  Grid2 as Grid,
  Alert,
  Stack,
} from '@mui/material';
import { useFormik } from 'formik';
import * as Yup from 'yup';
import InternoShell from '@/components/InternoShell';
import { LoadingState, ErrorState } from '@/components/StateViews';
import {
  listTiposTramite,
  createTipoTramite,
  updateTipoTramite,
  listAreas,
  type TipoTramiteInput,
} from '@/lib/services';
import type { TipoTramite, Area } from '@/lib/types';
import { HttpError } from '@/lib/apiClient';
import { useSnackbar } from '@/context/SnackbarContext';
import { useAuth } from '@/context/AuthContext';

const schema = Yup.object({
  codigo: Yup.string().required('El código es obligatorio'),
  nombre: Yup.string().required('El nombre es obligatorio'),
  descripcion: Yup.string(),
  slaHoras: Yup.number()
    .typeError('Debe ser un número')
    .required('El SLA es obligatorio')
    .min(1, 'Debe ser mayor a 0'),
});

const EMPTY = {
  codigo: '',
  nombre: '',
  descripcion: '',
  activo: true,
  requiereExterno: false,
  permiteInicioExterno: false,
  slaHoras: 48,
  areaInicialId: '',
};

function TiposContent() {
  const snackbar = useSnackbar();
  const { internalUser } = useAuth();
  const isAdmin = internalUser?.rol === 'ADMIN';
  const [tipos, setTipos] = useState<TipoTramite[]>([]);
  const [areas, setAreas] = useState<Area[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<TipoTramite | null>(null);
  const [open, setOpen] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [t, a] = await Promise.all([listTiposTramite(), listAreas()]);
      setTipos(t);
      setAreas(a);
    } catch (err) {
      setError(err instanceof HttpError ? err.message : 'Error al cargar tipos de trámite');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const formik = useFormik({
    initialValues: EMPTY,
    validationSchema: schema,
    enableReinitialize: true,
    onSubmit: async (values, helpers) => {
      try {
        const payload: TipoTramiteInput = {
          codigo: values.codigo,
          nombre: values.nombre,
          descripcion: values.descripcion || undefined,
          activo: values.activo,
          requiereExterno: values.requiereExterno,
          permiteInicioExterno: values.permiteInicioExterno,
          slaHoras: Number(values.slaHoras),
          areaInicialId: values.areaInicialId || undefined,
        };
        if (editing) {
          await updateTipoTramite(editing.id, payload);
          snackbar.success('Tipo actualizado');
        } else {
          await createTipoTramite(payload);
          snackbar.success('Tipo creado');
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
    formik.resetForm({ values: EMPTY });
    setOpen(true);
  };
  const openEdit = (t: TipoTramite) => {
    setEditing(t);
    formik.resetForm({
      values: {
        codigo: t.codigo,
        nombre: t.nombre,
        descripcion: t.descripcion ?? '',
        activo: t.activo,
        requiereExterno: t.requiereExterno,
        permiteInicioExterno: t.permiteInicioExterno,
        slaHoras: t.slaHoras,
        areaInicialId: t.areaInicialId ?? '',
      },
    });
    setOpen(true);
  };

  if (loading) return <LoadingState />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
        <Typography variant="h4" fontWeight={700}>
          Tipos de trámite
        </Typography>
        {isAdmin && (
          <Button variant="contained" onClick={openCreate} data-testid="new-tipo">
            Nuevo tipo
          </Button>
        )}
      </Box>
      {!isAdmin && (
        <Alert severity="info" sx={{ mb: 2 }}>
          Solo lectura. Se requiere rol ADMIN para crear o editar tipos.
        </Alert>
      )}
      <TableContainer component={Paper} variant="outlined">
        <Table size="small">
          <TableHead>
            <TableRow sx={{ '& th': { fontWeight: 700 } }}>
              <TableCell>Código</TableCell>
              <TableCell>Nombre</TableCell>
              <TableCell>SLA (h)</TableCell>
              <TableCell>Inicio externo</TableCell>
              <TableCell>Estado</TableCell>
              <TableCell align="right">Acciones</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {tipos.map((t) => (
              <TableRow key={t.id} hover>
                <TableCell>{t.codigo}</TableCell>
                <TableCell>{t.nombre}</TableCell>
                <TableCell>{t.slaHoras}</TableCell>
                <TableCell>
                  <Chip
                    label={t.permiteInicioExterno ? 'Sí' : 'No'}
                    color={t.permiteInicioExterno ? 'success' : 'default'}
                    size="small"
                  />
                </TableCell>
                <TableCell>
                  <Chip
                    label={t.activo ? 'Activo' : 'Inactivo'}
                    color={t.activo ? 'success' : 'default'}
                    size="small"
                  />
                </TableCell>
                <TableCell align="right">
                  {isAdmin && (
                    <Button size="small" onClick={() => openEdit(t)}>
                      Editar
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      <Dialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="md">
        <form onSubmit={formik.handleSubmit}>
          <DialogTitle>{editing ? 'Editar tipo de trámite' : 'Nuevo tipo de trámite'}</DialogTitle>
          <DialogContent>
            <Grid container spacing={2} sx={{ mt: 0 }}>
              <Grid size={{ xs: 12, md: 6 }}>
                <TextField
                  fullWidth
                  name="codigo"
                  label="Código"
                  value={formik.values.codigo}
                  onChange={formik.handleChange}
                  error={formik.touched.codigo && Boolean(formik.errors.codigo)}
                  helperText={formik.touched.codigo && formik.errors.codigo}
                />
              </Grid>
              <Grid size={{ xs: 12, md: 6 }}>
                <TextField
                  fullWidth
                  name="nombre"
                  label="Nombre"
                  value={formik.values.nombre}
                  onChange={formik.handleChange}
                  error={formik.touched.nombre && Boolean(formik.errors.nombre)}
                  helperText={formik.touched.nombre && formik.errors.nombre}
                />
              </Grid>
              <Grid size={{ xs: 12 }}>
                <TextField
                  fullWidth
                  multiline
                  minRows={2}
                  name="descripcion"
                  label="Descripción"
                  value={formik.values.descripcion}
                  onChange={formik.handleChange}
                />
              </Grid>
              <Grid size={{ xs: 12, md: 4 }}>
                <TextField
                  fullWidth
                  type="number"
                  name="slaHoras"
                  label="SLA (horas)"
                  value={formik.values.slaHoras}
                  onChange={formik.handleChange}
                  error={formik.touched.slaHoras && Boolean(formik.errors.slaHoras)}
                  helperText={formik.touched.slaHoras && formik.errors.slaHoras}
                />
              </Grid>
              <Grid size={{ xs: 12, md: 8 }}>
                <TextField
                  select
                  fullWidth
                  name="areaInicialId"
                  label="Área inicial (opcional)"
                  value={formik.values.areaInicialId}
                  onChange={formik.handleChange}
                >
                  <MenuItem value="">— Sin especificar —</MenuItem>
                  {areas.map((a) => (
                    <MenuItem key={a.id} value={a.id}>
                      {a.nombre}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid size={{ xs: 12 }}>
                <Stack direction="row" spacing={2} flexWrap="wrap">
                  <FormControlLabel
                    control={
                      <Switch
                        name="activo"
                        checked={formik.values.activo}
                        onChange={formik.handleChange}
                      />
                    }
                    label="Activo"
                  />
                  <FormControlLabel
                    control={
                      <Switch
                        name="requiereExterno"
                        checked={formik.values.requiereExterno}
                        onChange={formik.handleChange}
                      />
                    }
                    label="Requiere externo"
                  />
                  <FormControlLabel
                    control={
                      <Switch
                        name="permiteInicioExterno"
                        checked={formik.values.permiteInicioExterno}
                        onChange={formik.handleChange}
                      />
                    }
                    label="Permite inicio externo"
                  />
                </Stack>
              </Grid>
            </Grid>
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

export default function ConfigTiposPage() {
  return (
    <InternoShell>
      <TiposContent />
    </InternoShell>
  );
}
