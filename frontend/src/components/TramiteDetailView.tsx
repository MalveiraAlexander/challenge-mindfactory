'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  Box,
  Grid2 as Grid,
  Card,
  CardContent,
  Typography,
  Stack,
  Divider,
  Tabs,
  Tab,
  Button,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { useRouter } from 'next/navigation';
import type { Tramite, Movimiento, Comentario, Documento, Area } from '@/lib/types';
import type { Portal } from '@/lib/storage';
import {
  getTramite,
  getHistorial,
  listComentarios,
  listDocumentos,
  listAreas,
  workflowAction,
} from '@/lib/services';
import { HttpError } from '@/lib/apiClient';
import { LoadingState, ErrorState } from './StateViews';
import EstadoBadge from './EstadoBadge';
import PrioridadBadge from './PrioridadBadge';
import Timeline from './Timeline';
import ComentariosPanel from './ComentariosPanel';
import DocumentosPanel from './DocumentosPanel';
import WorkflowActions from './WorkflowActions';
import type { WorkflowActionDef } from '@/lib/workflow';
import { formatDate, humanLabel } from '@/lib/format';
import { useSnackbar } from '@/context/SnackbarContext';

interface Props {
  portal: Portal;
  tramiteId: string;
  backHref: string;
}

function Field({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <Box sx={{ mb: 1 }}>
      <Typography variant="caption" color="text.secondary" display="block">
        {label}
      </Typography>
      <Typography variant="body2">{value ?? '—'}</Typography>
    </Box>
  );
}

export default function TramiteDetailView({ portal, tramiteId, backHref }: Props) {
  const router = useRouter();
  const snackbar = useSnackbar();
  const [tramite, setTramite] = useState<Tramite | null>(null);
  const [historial, setHistorial] = useState<Movimiento[]>([]);
  const [comentarios, setComentarios] = useState<Comentario[]>([]);
  const [documentos, setDocumentos] = useState<Documento[]>([]);
  const [areas, setAreas] = useState<Area[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState(0);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [t, h, c, d] = await Promise.all([
        getTramite(portal, tramiteId),
        getHistorial(portal, tramiteId),
        listComentarios(portal, tramiteId),
        listDocumentos(portal, tramiteId),
      ]);
      setTramite(t);
      setHistorial(h);
      setComentarios(c);
      setDocumentos(d);
    } catch (err) {
      setError(err instanceof HttpError ? err.message : 'Error al cargar el trámite');
    } finally {
      setLoading(false);
    }
  }, [portal, tramiteId]);

  useEffect(() => {
    loadAll();
    if (portal === 'internal') {
      listAreas()
        .then(setAreas)
        .catch(() => undefined);
    }
  }, [loadAll, portal]);

  const refreshComentarios = useCallback(() => {
    listComentarios(portal, tramiteId)
      .then(setComentarios)
      .catch(() => undefined);
  }, [portal, tramiteId]);

  const refreshDocumentos = useCallback(() => {
    listDocumentos(portal, tramiteId)
      .then(setDocumentos)
      .catch(() => undefined);
  }, [portal, tramiteId]);

  const handleAction = async (def: WorkflowActionDef, body: Record<string, unknown>) => {
    try {
      await workflowAction(portal, tramiteId, def.action, body);
      snackbar.success(`Acción "${def.label}" realizada`);
      await loadAll();
    } catch (err) {
      snackbar.error(err instanceof HttpError ? err.message : 'No se pudo ejecutar la acción');
      throw err;
    }
  };

  if (loading) return <LoadingState />;
  if (error) return <ErrorState message={error} onRetry={loadAll} />;
  if (!tramite) return null;

  return (
    <Box>
      <Button startIcon={<ArrowBackIcon />} onClick={() => router.push(backHref)} sx={{ mb: 2 }}>
        Volver
      </Button>

      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Stack direction="row" alignItems="center" spacing={2} flexWrap="wrap" useFlexGap>
            <Typography variant="h5" fontWeight={700}>
              {tramite.numero} · {tramite.titulo}
            </Typography>
            <EstadoBadge estado={tramite.estado} size="medium" />
            <PrioridadBadge prioridad={tramite.prioridad} size="medium" />
            {tramite.slaVencido && <EstadoBadge estado={tramite.estado} />}
          </Stack>
          {tramite.slaVencido && (
            <Typography color="error" variant="body2" sx={{ mt: 1 }}>
              SLA vencido
            </Typography>
          )}
          <Divider sx={{ my: 2 }} />
          <Grid container spacing={2}>
            <Grid size={{ xs: 6, md: 3 }}>
              <Field label="Tipo" value={tramite.tipoTramiteNombre} />
            </Grid>
            <Grid size={{ xs: 6, md: 3 }}>
              <Field label="Origen" value={humanLabel(tramite.origen)} />
            </Grid>
            <Grid size={{ xs: 6, md: 3 }}>
              <Field label="Área actual" value={tramite.areaActualNombre} />
            </Grid>
            <Grid size={{ xs: 6, md: 3 }}>
              <Field label="Asignado a" value={tramite.usuarioAsignadoNombre} />
            </Grid>
            <Grid size={{ xs: 6, md: 3 }}>
              <Field label="Usuario externo" value={tramite.usuarioExternoNombre} />
            </Grid>
            <Grid size={{ xs: 6, md: 3 }}>
              <Field label="SLA (horas)" value={tramite.slaHoras ?? '—'} />
            </Grid>
            <Grid size={{ xs: 6, md: 3 }}>
              <Field label="Creado" value={formatDate(tramite.fechaCreacion)} />
            </Grid>
            <Grid size={{ xs: 6, md: 3 }}>
              <Field label="Actualizado" value={formatDate(tramite.fechaActualizacion)} />
            </Grid>
            <Grid size={{ xs: 12 }}>
              <Field label="Descripción" value={tramite.descripcion} />
            </Grid>
          </Grid>

          <Divider sx={{ my: 2 }} />
          <Typography variant="subtitle2" gutterBottom>
            Acciones disponibles
          </Typography>
          <WorkflowActions
            portal={portal}
            tramite={tramite}
            areas={areas}
            onAction={handleAction}
          />
        </CardContent>
      </Card>

      <Grid container spacing={3}>
        <Grid size={{ xs: 12, md: 5 }}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Historial
              </Typography>
              <Timeline movimientos={historial} />
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, md: 7 }}>
          <Card>
            <CardContent>
              <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 2 }}>
                <Tab label={`Comentarios (${comentarios.length})`} />
                <Tab label={`Documentos (${documentos.length})`} />
              </Tabs>
              {tab === 0 && (
                <ComentariosPanel
                  portal={portal}
                  tramiteId={tramiteId}
                  comentarios={comentarios}
                  onAdded={refreshComentarios}
                />
              )}
              {tab === 1 && (
                <DocumentosPanel
                  portal={portal}
                  tramiteId={tramiteId}
                  documentos={documentos}
                  onChanged={refreshDocumentos}
                />
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
}
