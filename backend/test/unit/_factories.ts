import { Tramite } from '../../src/domain/entities/Tramite';
import {
  EstadoTramite,
  OrigenTramite,
  Prioridad,
  TipoUsuario,
} from '../../src/domain/shared/enums';

export const AREA_LEGAL = 'area-legal';
export const AREA_COMPRAS = 'area-compras';
export const EXT_ID = 'ext-1';

/** Construye un Tramite en el estado deseado para tests de dominio. */
export function makeTramite(
  overrides: Partial<Parameters<typeof Tramite.fromPersistence>[0]> = {},
): Tramite {
  return Tramite.fromPersistence({
    id: 'tr-1',
    numero: 'TR-2026-00001',
    tipoTramiteId: 'tipo-1',
    titulo: 'Test',
    descripcion: 'desc',
    origen: OrigenTramite.EXTERNO_INTERNO,
    estado: EstadoTramite.INGRESADO,
    prioridad: Prioridad.MEDIA,
    areaActualId: AREA_LEGAL,
    usuarioAsignadoId: null,
    usuarioExternoId: EXT_ID,
    creadoPorTipo: TipoUsuario.EXTERNO,
    creadoPorId: EXT_ID,
    fechaCreacion: new Date('2026-01-01T00:00:00Z'),
    fechaActualizacion: new Date('2026-01-01T00:00:00Z'),
    fechaCierre: null,
    version: 0,
    ...overrides,
  });
}
