import { describe, it, expect } from 'vitest';
import { screen } from '@testing-library/react';
import { renderWithProviders } from '@/test/utils';
import Timeline from '../Timeline';
import type { Movimiento } from '@/lib/types';

const movimientos: Movimiento[] = [
  {
    id: '1',
    tramiteId: 't1',
    estadoAnterior: 'BORRADOR',
    estadoNuevo: 'INGRESADO',
    areaAnteriorNombre: null,
    areaNuevaNombre: 'Mesa de Entrada',
    usuarioTipo: 'INTERNO',
    usuarioId: 'u1',
    accion: 'INGRESAR',
    comentario: 'Ingresado por mesa',
    fecha: '2026-06-01T10:00:00.000Z',
  },
  {
    id: '2',
    tramiteId: 't1',
    estadoAnterior: 'INGRESADO',
    estadoNuevo: 'EN_REVISION',
    areaAnteriorNombre: 'Mesa de Entrada',
    areaNuevaNombre: 'Legales',
    usuarioTipo: 'INTERNO',
    usuarioId: 'u2',
    accion: 'TOMAR',
    comentario: null,
    fecha: '2026-06-02T10:00:00.000Z',
  },
];

describe('Timeline', () => {
  it('renders one item per movimiento', () => {
    renderWithProviders(<Timeline movimientos={movimientos} />);
    expect(screen.getAllByTestId('timeline-item')).toHaveLength(2);
    expect(screen.getByText(/Ingresado por mesa/)).toBeInTheDocument();
  });

  it('renders an empty state when there are no movimientos', () => {
    renderWithProviders(<Timeline movimientos={[]} />);
    expect(screen.getByTestId('empty-state')).toBeInTheDocument();
  });
});
