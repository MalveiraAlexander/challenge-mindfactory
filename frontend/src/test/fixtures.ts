import type { Tramite } from '@/lib/types';

export function makeTramite(overrides: Partial<Tramite> = {}): Tramite {
  return {
    id: 't1',
    numero: 'TR-0001',
    tipoTramiteId: 'tt1',
    tipoTramiteNombre: 'Licencia',
    titulo: 'Solicitud de licencia',
    descripcion: 'Descripción',
    origen: 'EXTERNO_INTERNO',
    estado: 'EN_REVISION',
    prioridad: 'ALTA',
    areaActualId: 'a1',
    areaActualNombre: 'Legales',
    usuarioAsignadoId: null,
    usuarioAsignadoNombre: null,
    usuarioExternoId: 'u1',
    usuarioExternoNombre: 'Juan',
    creadoPorTipo: 'EXTERNO',
    slaHoras: 48,
    slaVencido: false,
    fechaCreacion: '2026-06-01T10:00:00.000Z',
    fechaActualizacion: '2026-06-02T10:00:00.000Z',
    fechaCierre: null,
    version: 1,
    ...overrides,
  };
}
