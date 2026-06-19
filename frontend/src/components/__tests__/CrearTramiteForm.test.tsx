import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, fireEvent, waitFor } from '@testing-library/react';
import { renderWithProviders } from '@/test/utils';
import CrearTramiteForm from '../CrearTramiteForm';
import * as services from '@/lib/services';
import type { TipoTramite } from '@/lib/types';

vi.mock('@/lib/services');

const tipo: TipoTramite = {
  id: 'tt1',
  codigo: 'LIC',
  nombre: 'Licencia',
  descripcion: null,
  activo: true,
  requiereExterno: false,
  permiteInicioExterno: true,
  slaHoras: 48,
  areaInicialId: null,
};

describe('CrearTramiteForm', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(services.listTiposTramite).mockResolvedValue([tipo]);
    vi.mocked(services.listAreas).mockResolvedValue([]);
  });

  it('loads tipos and shows the form fields', async () => {
    renderWithProviders(
      <CrearTramiteForm
        portal="external"
        origenes={['EXTERNO_INTERNO']}
        onlyExternalStart
        successBase="/x"
      />,
    );
    await waitFor(() => expect(screen.getByTestId('titulo-input')).toBeInTheDocument());
    expect(screen.getByTestId('descripcion-input')).toBeInTheDocument();
    expect(services.listTiposTramite).toHaveBeenCalled();
  });

  it('validates required fields before submitting', async () => {
    renderWithProviders(
      <CrearTramiteForm
        portal="external"
        origenes={['EXTERNO_INTERNO']}
        onlyExternalStart
        successBase="/x"
      />,
    );
    await waitFor(() => expect(screen.getByTestId('crear-submit')).toBeInTheDocument());
    fireEvent.click(screen.getByTestId('crear-submit'));
    await waitFor(() => {
      expect(screen.getByText('El título es obligatorio')).toBeInTheDocument();
    });
    expect(services.createTramite).not.toHaveBeenCalled();
  });
});
