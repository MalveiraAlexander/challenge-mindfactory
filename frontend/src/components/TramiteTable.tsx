'use client';

import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TablePagination,
  Paper,
  Chip,
  Box,
} from '@mui/material';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import type { Tramite } from '@/lib/types';
import EstadoBadge from './EstadoBadge';
import PrioridadBadge from './PrioridadBadge';
import { formatDate, humanLabel } from '@/lib/format';
import { EmptyState } from './StateViews';

interface Props {
  items: Tramite[];
  total: number;
  page: number; // zero-based
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
  onRowClick: (t: Tramite) => void;
}

export default function TramiteTable({
  items,
  total,
  page,
  pageSize,
  onPageChange,
  onPageSizeChange,
  onRowClick,
}: Props) {
  if (items.length === 0) {
    return <EmptyState message="No se encontraron trámites con los filtros aplicados." />;
  }

  return (
    <TableContainer component={Paper} variant="outlined" data-testid="tramite-table">
      <Table size="small">
        <TableHead>
          <TableRow sx={{ '& th': { fontWeight: 700 } }}>
            <TableCell>Número</TableCell>
            <TableCell>Título</TableCell>
            <TableCell>Tipo</TableCell>
            <TableCell>Estado</TableCell>
            <TableCell>Prioridad</TableCell>
            <TableCell>Origen</TableCell>
            <TableCell>Área actual</TableCell>
            <TableCell>SLA</TableCell>
            <TableCell>Actualizado</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {items.map((t) => (
            <TableRow
              key={t.id}
              hover
              onClick={() => onRowClick(t)}
              sx={{
                cursor: 'pointer',
                ...(t.slaVencido ? { backgroundColor: 'rgba(244,67,54,0.08)' } : {}),
              }}
              data-testid="tramite-row"
            >
              <TableCell>{t.numero}</TableCell>
              <TableCell>{t.titulo}</TableCell>
              <TableCell>{t.tipoTramiteNombre}</TableCell>
              <TableCell>
                <EstadoBadge estado={t.estado} />
              </TableCell>
              <TableCell>
                <PrioridadBadge prioridad={t.prioridad} />
              </TableCell>
              <TableCell>{humanLabel(t.origen)}</TableCell>
              <TableCell>{t.areaActualNombre ?? '—'}</TableCell>
              <TableCell>
                {t.slaVencido ? (
                  <Chip
                    icon={<WarningAmberIcon />}
                    label="Vencido"
                    color="error"
                    size="small"
                    data-testid="sla-vencido"
                  />
                ) : (
                  <Box component="span" sx={{ color: 'success.main' }}>
                    En plazo
                  </Box>
                )}
              </TableCell>
              <TableCell>{formatDate(t.fechaActualizacion)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <TablePagination
        component="div"
        count={total}
        page={page}
        rowsPerPage={pageSize}
        onPageChange={(_, p) => onPageChange(p)}
        onRowsPerPageChange={(e) => onPageSizeChange(parseInt(e.target.value, 10))}
        rowsPerPageOptions={[10, 20, 50]}
        labelRowsPerPage="Filas por página"
      />
    </TableContainer>
  );
}
