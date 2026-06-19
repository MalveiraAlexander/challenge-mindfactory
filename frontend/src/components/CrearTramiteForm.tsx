'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useFormik } from 'formik';
import * as Yup from 'yup';
import {
  Box,
  Card,
  CardContent,
  Typography,
  TextField,
  MenuItem,
  Button,
  Grid2 as Grid,
  Stack,
  Autocomplete,
  CircularProgress,
} from '@mui/material';
import type { Portal } from '@/lib/storage';
import type { TipoTramite, Area, Origen, ExternalUserOption } from '@/lib/types';
import { listTiposTramite, listAreas, createTramite, searchUsuariosExternos } from '@/lib/services';
import { PRIORIDADES } from '@/lib/workflow';
import { humanLabel } from '@/lib/format';
import { useSnackbar } from '@/context/SnackbarContext';
import { HttpError } from '@/lib/apiClient';
import { LoadingState, ErrorState } from './StateViews';

interface Props {
  portal: Portal;
  /** allowed origenes for this portal */
  origenes: Origen[];
  /** filter tipos: only those with permiteInicioExterno (external) */
  onlyExternalStart?: boolean;
  successBase: string; // e.g. '/interno/tramites'
}

const schema = Yup.object({
  tipoTramiteId: Yup.string().required('Seleccioná un tipo de trámite'),
  titulo: Yup.string().required('El título es obligatorio').max(200, 'Máximo 200 caracteres'),
  descripcion: Yup.string().required('La descripción es obligatoria'),
  origen: Yup.string().required('Seleccioná el origen'),
  prioridad: Yup.string().required('Seleccioná la prioridad'),
  areaDestinoId: Yup.string(),
  usuarioExternoId: Yup.string().when('origen', {
    is: 'INTERNO_EXTERNO',
    then: (s) => s.required('Seleccioná el usuario externo'),
    otherwise: (s) => s.optional(),
  }),
});

export default function CrearTramiteForm({
  portal,
  origenes,
  onlyExternalStart,
  successBase,
}: Props) {
  const router = useRouter();
  const snackbar = useSnackbar();
  const [tipos, setTipos] = useState<TipoTramite[]>([]);
  const [areas, setAreas] = useState<Area[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Búsqueda dinámica de usuarios externos (autocomplete).
  const [externoInput, setExternoInput] = useState('');
  const [externoOptions, setExternoOptions] = useState<ExternalUserOption[]>([]);
  const [externoSelected, setExternoSelected] = useState<ExternalUserOption | null>(null);
  const [externoLoading, setExternoLoading] = useState(false);

  const load = async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const promises: [Promise<TipoTramite[]>, Promise<Area[]>?] = [listTiposTramite(portal)];
      if (portal === 'internal') promises[1] = listAreas();
      const [t, a] = await Promise.all(promises);
      let filtered = t.filter((x) => x.activo);
      if (onlyExternalStart) filtered = filtered.filter((x) => x.permiteInicioExterno);
      setTipos(filtered);
      if (a) setAreas(a);
    } catch (err) {
      setLoadError(err instanceof HttpError ? err.message : 'Error al cargar datos del formulario');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const formik = useFormik({
    initialValues: {
      tipoTramiteId: '',
      titulo: '',
      descripcion: '',
      origen: origenes[0] ?? '',
      prioridad: 'MEDIA',
      areaDestinoId: '',
      usuarioExternoId: '',
    },
    validationSchema: schema,
    onSubmit: async (values, helpers) => {
      try {
        const payload: Parameters<typeof createTramite>[1] = {
          tipoTramiteId: values.tipoTramiteId,
          titulo: values.titulo,
          descripcion: values.descripcion,
          origen: values.origen as Origen,
          prioridad: values.prioridad as (typeof PRIORIDADES)[number],
        };
        if (values.areaDestinoId) payload.areaDestinoId = values.areaDestinoId;
        if (values.usuarioExternoId) payload.usuarioExternoId = values.usuarioExternoId;
        const res = await createTramite(portal, payload);
        snackbar.success('Trámite creado');
        router.push(`${successBase}/${res.id}`);
      } catch (err) {
        if (err instanceof HttpError) {
          const fields = err.fieldErrors;
          if (fields) {
            Object.entries(fields).forEach(([k, v]) => helpers.setFieldError(k, String(v)));
          }
          snackbar.error(err.message);
        } else {
          snackbar.error('Error inesperado');
        }
      }
    },
  });

  // Debounce de la búsqueda de usuarios externos (solo cuando aplica).
  useEffect(() => {
    if (portal !== 'internal' || formik.values.origen !== 'INTERNO_EXTERNO') return;
    let active = true;
    setExternoLoading(true);
    const handle = setTimeout(async () => {
      try {
        const results = await searchUsuariosExternos(externoInput.trim());
        if (active) setExternoOptions(results);
      } catch {
        if (active) setExternoOptions([]);
      } finally {
        if (active) setExternoLoading(false);
      }
    }, 300);
    return () => {
      active = false;
      clearTimeout(handle);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [externoInput, formik.values.origen]);

  if (loading) return <LoadingState />;
  if (loadError) return <ErrorState message={loadError} onRetry={load} />;

  const showExternoInterno = formik.values.origen === 'INTERNO_EXTERNO';

  // Solo los tipos compatibles con el origen elegido (evita el error de negocio del backend):
  //  - Interno→Externo requiere un tipo con `requiereExterno`.
  //  - Interno→Interno usa tipos sin intervención externa.
  //  - Externo→Interno ya viene filtrado por `permiteInicioExterno` (onlyExternalStart).
  const visibleTipos = tipos.filter((t) => {
    if (portal === 'external') return true;
    if (formik.values.origen === 'INTERNO_EXTERNO') return t.requiereExterno;
    if (formik.values.origen === 'INTERNO_INTERNO') return !t.requiereExterno;
    return true;
  });

  return (
    <Box>
      <Typography variant="h4" fontWeight={700} gutterBottom>
        Nuevo trámite
      </Typography>
      <Card>
        <CardContent>
          <form onSubmit={formik.handleSubmit} noValidate>
            <Grid container spacing={2}>
              <Grid size={{ xs: 12, md: 6 }}>
                <TextField
                  select
                  fullWidth
                  name="tipoTramiteId"
                  label="Tipo de trámite"
                  value={formik.values.tipoTramiteId}
                  onChange={formik.handleChange}
                  onBlur={formik.handleBlur}
                  error={formik.touched.tipoTramiteId && Boolean(formik.errors.tipoTramiteId)}
                  helperText={formik.touched.tipoTramiteId && formik.errors.tipoTramiteId}
                  inputProps={{ 'data-testid': 'tipo-select' }}
                >
                  {visibleTipos.length === 0 && (
                    <MenuItem disabled>No hay tipos para este origen</MenuItem>
                  )}
                  {visibleTipos.map((t) => (
                    <MenuItem key={t.id} value={t.id}>
                      {t.nombre} ({t.codigo})
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid size={{ xs: 12, md: 6 }}>
                <TextField
                  select
                  fullWidth
                  name="origen"
                  label="Origen"
                  value={formik.values.origen}
                  onChange={(e) => {
                    formik.handleChange(e);
                    formik.setFieldValue('tipoTramiteId', ''); // el tipo depende del origen
                  }}
                  onBlur={formik.handleBlur}
                  error={formik.touched.origen && Boolean(formik.errors.origen)}
                  helperText={formik.touched.origen && formik.errors.origen}
                  disabled={origenes.length === 1}
                  inputProps={{ 'data-testid': 'origen-select' }}
                >
                  {origenes.map((o) => (
                    <MenuItem key={o} value={o}>
                      {humanLabel(o)}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid size={{ xs: 12 }}>
                <TextField
                  fullWidth
                  name="titulo"
                  label="Título"
                  value={formik.values.titulo}
                  onChange={formik.handleChange}
                  onBlur={formik.handleBlur}
                  error={formik.touched.titulo && Boolean(formik.errors.titulo)}
                  helperText={formik.touched.titulo && formik.errors.titulo}
                  inputProps={{ 'data-testid': 'titulo-input' }}
                />
              </Grid>
              <Grid size={{ xs: 12 }}>
                <TextField
                  fullWidth
                  multiline
                  minRows={4}
                  name="descripcion"
                  label="Descripción"
                  value={formik.values.descripcion}
                  onChange={formik.handleChange}
                  onBlur={formik.handleBlur}
                  error={formik.touched.descripcion && Boolean(formik.errors.descripcion)}
                  helperText={formik.touched.descripcion && formik.errors.descripcion}
                  inputProps={{ 'data-testid': 'descripcion-input' }}
                />
              </Grid>
              <Grid size={{ xs: 12, md: 6 }}>
                <TextField
                  select
                  fullWidth
                  name="prioridad"
                  label="Prioridad"
                  value={formik.values.prioridad}
                  onChange={formik.handleChange}
                >
                  {PRIORIDADES.map((p) => (
                    <MenuItem key={p} value={p}>
                      {humanLabel(p)}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>
              {portal === 'internal' && (
                <Grid size={{ xs: 12, md: 6 }}>
                  <TextField
                    select
                    fullWidth
                    name="areaDestinoId"
                    label="Área destino (opcional)"
                    value={formik.values.areaDestinoId}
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
              )}
              {portal === 'internal' && showExternoInterno && (
                <Grid size={{ xs: 12, md: 6 }}>
                  <Autocomplete
                    options={externoOptions}
                    value={externoSelected}
                    loading={externoLoading}
                    filterOptions={(x) => x}
                    noOptionsText="Sin resultados"
                    loadingText="Buscando…"
                    isOptionEqualToValue={(o, v) => o.id === v.id}
                    getOptionLabel={(o) =>
                      `${o.nombre} — ${o.documento}${o.organizacion ? ` (${o.organizacion})` : ''}`
                    }
                    onInputChange={(_e, val) => setExternoInput(val)}
                    onChange={(_e, val) => {
                      setExternoSelected(val);
                      formik.setFieldValue('usuarioExternoId', val?.id ?? '');
                    }}
                    onBlur={() => formik.setFieldTouched('usuarioExternoId', true)}
                    renderOption={(props, o) => (
                      <li {...props} key={o.id}>
                        <Box>
                          <Typography variant="body2">{o.nombre}</Typography>
                          <Typography variant="caption" color="text.secondary">
                            {o.email} · Doc {o.documento}
                            {o.organizacion ? ` · ${o.organizacion}` : ''}
                          </Typography>
                        </Box>
                      </li>
                    )}
                    renderInput={(params) => (
                      <TextField
                        {...params}
                        label="Usuario externo"
                        placeholder="Buscar por nombre, email o documento…"
                        error={
                          formik.touched.usuarioExternoId && Boolean(formik.errors.usuarioExternoId)
                        }
                        helperText={
                          (formik.touched.usuarioExternoId && formik.errors.usuarioExternoId) ||
                          'Requerido para origen Interno → Externo'
                        }
                        inputProps={{ ...params.inputProps, 'data-testid': 'externo-search' }}
                        InputProps={{
                          ...params.InputProps,
                          endAdornment: (
                            <>
                              {externoLoading ? <CircularProgress size={18} /> : null}
                              {params.InputProps.endAdornment}
                            </>
                          ),
                        }}
                      />
                    )}
                  />
                </Grid>
              )}
            </Grid>
            <Stack direction="row" spacing={1} sx={{ mt: 3 }}>
              <Button
                type="submit"
                variant="contained"
                size="large"
                disabled={formik.isSubmitting}
                data-testid="crear-submit"
              >
                Crear trámite
              </Button>
              <Button variant="text" onClick={() => router.push(successBase)}>
                Cancelar
              </Button>
            </Stack>
          </form>
        </CardContent>
      </Card>
    </Box>
  );
}
