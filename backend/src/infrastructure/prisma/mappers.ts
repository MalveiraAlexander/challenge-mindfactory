import { Tramite as PrismaTramite } from '@prisma/client';
import { Tramite } from '../../domain/entities/Tramite';
import { EstadoTramite, OrigenTramite, Prioridad, TipoUsuario } from '../../domain/shared/enums';

/** Mapea una fila Prisma al agregado de dominio (sin filtrar el ORM hacia arriba). */
export function toTramiteDomain(row: PrismaTramite): Tramite {
  return Tramite.fromPersistence({
    id: row.id,
    numero: row.numero,
    tipoTramiteId: row.tipoTramiteId,
    titulo: row.titulo,
    descripcion: row.descripcion,
    origen: row.origen as OrigenTramite,
    estado: row.estado as EstadoTramite,
    prioridad: row.prioridad as Prioridad,
    areaActualId: row.areaActualId,
    usuarioAsignadoId: row.usuarioAsignadoId,
    usuarioExternoId: row.usuarioExternoId,
    creadoPorTipo: row.creadoPorTipo as TipoUsuario,
    creadoPorId: row.creadoPorId,
    fechaCreacion: row.fechaCreacion,
    fechaActualizacion: row.fechaActualizacion,
    fechaCierre: row.fechaCierre,
    version: row.version,
  });
}
