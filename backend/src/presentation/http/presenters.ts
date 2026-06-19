import { TramiteView } from '../../domain/repositories/TramiteRepository';

/** Aplana un TramiteView a la forma JSON que consume el frontend. */
export function presentTramite(view: TramiteView) {
  const s = view.tramite.toSnapshot();
  return {
    id: s.id,
    numero: view.numero,
    tipoTramiteId: s.tipoTramiteId,
    tipoTramiteNombre: view.tipoTramiteNombre,
    titulo: view.titulo,
    descripcion: view.descripcion,
    origen: s.origen,
    estado: s.estado,
    prioridad: view.prioridad,
    areaActualId: s.areaActualId,
    areaActualNombre: view.areaActualNombre,
    usuarioAsignadoId: s.usuarioAsignadoId,
    usuarioAsignadoNombre: view.usuarioAsignadoNombre,
    usuarioExternoId: s.usuarioExternoId,
    usuarioExternoNombre: view.usuarioExternoNombre,
    creadoPorTipo: s.creadoPorTipo,
    slaHoras: view.slaHoras,
    slaVencido: view.slaVencido,
    fechaCreacion: view.fechaCreacion,
    fechaActualizacion: view.fechaActualizacion,
    fechaCierre: view.fechaCierre,
    version: s.version,
  };
}
