'use client';

import { Grid2 as Grid, TextField, MenuItem, Button, Stack } from '@mui/material';
import type { Area } from '@/lib/types';
import { ESTADOS, PRIORIDADES, ORIGENES } from '@/lib/workflow';
import { humanLabel } from '@/lib/format';
import type { TramiteFilters as Filters } from '@/lib/services';

interface Props {
  value: Filters;
  areas?: Area[];
  showAreaFilter?: boolean;
  onChange: (value: Filters) => void;
  onApply: () => void;
  onClear: () => void;
}

export default function TramiteFilters({
  value,
  areas = [],
  showAreaFilter = true,
  onChange,
  onApply,
  onClear,
}: Props) {
  const set = (k: keyof Filters, v: string) => onChange({ ...value, [k]: v });

  return (
    <Grid container spacing={2} sx={{ mb: 2 }} data-testid="tramite-filters">
      <Grid size={{ xs: 12, sm: 6, md: 3 }}>
        <TextField
          fullWidth
          size="small"
          label="Buscar texto"
          value={value.texto ?? ''}
          onChange={(e) => set('texto', e.target.value)}
          inputProps={{ 'data-testid': 'filter-texto' }}
        />
      </Grid>
      <Grid size={{ xs: 12, sm: 6, md: 2 }}>
        <TextField
          select
          fullWidth
          size="small"
          label="Estado"
          value={value.estado ?? ''}
          onChange={(e) => set('estado', e.target.value)}
          inputProps={{ 'data-testid': 'filter-estado' }}
        >
          <MenuItem value="">Todos</MenuItem>
          {ESTADOS.map((e) => (
            <MenuItem key={e} value={e}>
              {humanLabel(e)}
            </MenuItem>
          ))}
        </TextField>
      </Grid>
      <Grid size={{ xs: 12, sm: 6, md: 2 }}>
        <TextField
          select
          fullWidth
          size="small"
          label="Origen"
          value={value.origen ?? ''}
          onChange={(e) => set('origen', e.target.value)}
        >
          <MenuItem value="">Todos</MenuItem>
          {ORIGENES.map((o) => (
            <MenuItem key={o} value={o}>
              {humanLabel(o)}
            </MenuItem>
          ))}
        </TextField>
      </Grid>
      <Grid size={{ xs: 12, sm: 6, md: 2 }}>
        <TextField
          select
          fullWidth
          size="small"
          label="Prioridad"
          value={value.prioridad ?? ''}
          onChange={(e) => set('prioridad', e.target.value)}
        >
          <MenuItem value="">Todas</MenuItem>
          {PRIORIDADES.map((p) => (
            <MenuItem key={p} value={p}>
              {humanLabel(p)}
            </MenuItem>
          ))}
        </TextField>
      </Grid>
      {showAreaFilter && (
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <TextField
            select
            fullWidth
            size="small"
            label="Área actual"
            value={value.areaActualId ?? ''}
            onChange={(e) => set('areaActualId', e.target.value)}
          >
            <MenuItem value="">Todas</MenuItem>
            {areas.map((a) => (
              <MenuItem key={a.id} value={a.id}>
                {a.nombre}
              </MenuItem>
            ))}
          </TextField>
        </Grid>
      )}
      <Grid size={{ xs: 12, sm: 6, md: 2 }}>
        <TextField
          fullWidth
          size="small"
          type="date"
          label="Desde"
          InputLabelProps={{ shrink: true }}
          value={value.desde ?? ''}
          onChange={(e) => set('desde', e.target.value)}
        />
      </Grid>
      <Grid size={{ xs: 12, sm: 6, md: 2 }}>
        <TextField
          fullWidth
          size="small"
          type="date"
          label="Hasta"
          InputLabelProps={{ shrink: true }}
          value={value.hasta ?? ''}
          onChange={(e) => set('hasta', e.target.value)}
        />
      </Grid>
      <Grid size={{ xs: 12 }}>
        <Stack direction="row" spacing={1}>
          <Button variant="contained" onClick={onApply} data-testid="filter-apply">
            Aplicar filtros
          </Button>
          <Button variant="text" onClick={onClear} data-testid="filter-clear">
            Limpiar
          </Button>
        </Stack>
      </Grid>
    </Grid>
  );
}
