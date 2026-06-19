'use client';

import { useEffect, useState, useCallback } from 'react';
import {
  Grid2 as Grid,
  Card,
  CardContent,
  Typography,
  Box,
  Stack,
  Chip,
  Paper,
  List,
  ListItem,
  ListItemText,
} from '@mui/material';
import InternoShell from '@/components/InternoShell';
import { LoadingState, ErrorState } from '@/components/StateViews';
import { getDashboard } from '@/lib/services';
import type { DashboardData } from '@/lib/types';
import { HttpError } from '@/lib/apiClient';
import { humanLabel, formatDate } from '@/lib/format';

function StatCard({
  title,
  value,
  color,
}: {
  title: string;
  value: string | number;
  color?: string;
}) {
  return (
    <Card sx={{ height: '100%' }}>
      <CardContent>
        <Typography variant="overline" color="text.secondary">
          {title}
        </Typography>
        <Typography variant="h4" fontWeight={700} sx={{ color }}>
          {value}
        </Typography>
      </CardContent>
    </Card>
  );
}

function DashboardContent() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setData(await getDashboard());
    } catch (err) {
      setError(err instanceof HttpError ? err.message : 'Error al cargar el dashboard');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <LoadingState />;
  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!data) return null;

  const totalTramites = Object.values(data.porEstado).reduce((a, b) => a + b, 0);

  return (
    <Box>
      <Typography variant="h4" fontWeight={700} gutterBottom>
        Dashboard
      </Typography>

      <Grid container spacing={3} sx={{ mb: 1 }}>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StatCard title="Total trámites" value={totalTramites} />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StatCard title="Vencidos SLA" value={data.vencidosPorSla} color="#d32f2f" />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StatCard
            title="Prom. resolución (h)"
            value={data.promedioResolucionHoras?.toFixed?.(1) ?? data.promedioResolucionHoras}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StatCard title="Áreas activas" value={data.porArea.length} />
        </Grid>
      </Grid>

      <Grid container spacing={3} sx={{ mt: 0 }}>
        <Grid size={{ xs: 12, md: 6 }}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Trámites por estado
              </Typography>
              <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                {Object.entries(data.porEstado).map(([estado, n]) => (
                  <Chip key={estado} label={`${humanLabel(estado)}: ${n}`} variant="outlined" />
                ))}
                {Object.keys(data.porEstado).length === 0 && (
                  <Typography color="text.secondary">Sin datos</Typography>
                )}
              </Stack>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, md: 6 }}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Trámites por origen
              </Typography>
              <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                {Object.entries(data.porOrigen).map(([origen, n]) => (
                  <Chip
                    key={origen}
                    label={`${humanLabel(origen)}: ${n}`}
                    color="primary"
                    variant="outlined"
                  />
                ))}
                {Object.keys(data.porOrigen).length === 0 && (
                  <Typography color="text.secondary">Sin datos</Typography>
                )}
              </Stack>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, md: 6 }}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Trámites por área
              </Typography>
              {data.porArea.length === 0 ? (
                <Typography color="text.secondary">Sin datos</Typography>
              ) : (
                <List dense>
                  {data.porArea.map((a) => (
                    <ListItem
                      key={a.areaId}
                      secondaryAction={<Chip label={a.cantidad} size="small" />}
                    >
                      <ListItemText primary={a.areaNombre} />
                    </ListItem>
                  ))}
                </List>
              )}
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, md: 6 }}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Últimos movimientos
              </Typography>
              {data.ultimosMovimientos.length === 0 ? (
                <Typography color="text.secondary">Sin movimientos</Typography>
              ) : (
                <List dense>
                  {data.ultimosMovimientos.slice(0, 8).map((m) => (
                    <Paper key={m.id} variant="outlined" sx={{ mb: 1, p: 1 }}>
                      <Typography variant="body2">
                        <strong>{humanLabel(m.accion)}</strong> · {humanLabel(m.estadoNuevo)}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {formatDate(m.fecha)}
                        {m.comentario ? ` — ${m.comentario}` : ''}
                      </Typography>
                    </Paper>
                  ))}
                </List>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
}

export default function InternoDashboardPage() {
  return (
    <InternoShell>
      <DashboardContent />
    </InternoShell>
  );
}
