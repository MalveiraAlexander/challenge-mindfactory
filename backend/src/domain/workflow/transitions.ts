import { AccionMovimiento, EstadoTramite } from '../shared/enums';

/**
 * Tabla declarativa de transiciones permitidas (estado actual -> acción -> estado destino).
 * Es la misma verdad que codifican los métodos del agregado Tramite; se expone como dato
 * para tests de "reglas de transición" y para que la UI calcule acciones disponibles.
 */
export const TRANSICIONES: Readonly<Record<AccionMovimiento, EstadoTramite[]>> = {
  [AccionMovimiento.CREAR]: [],
  [AccionMovimiento.INGRESAR]: [EstadoTramite.BORRADOR],
  [AccionMovimiento.TOMAR]: [EstadoTramite.INGRESADO, EstadoTramite.ESPERANDO_INTERNO],
  [AccionMovimiento.ASIGNAR]: [
    EstadoTramite.INGRESADO,
    EstadoTramite.EN_REVISION,
    EstadoTramite.ESPERANDO_INTERNO,
  ],
  [AccionMovimiento.DERIVAR]: [EstadoTramite.EN_REVISION, EstadoTramite.INGRESADO],
  [AccionMovimiento.OBSERVAR]: [EstadoTramite.EN_REVISION],
  [AccionMovimiento.RESPONDER_OBSERVACION]: [EstadoTramite.OBSERVADO],
  [AccionMovimiento.SOLICITAR_INTERVENCION_EXTERNA]: [
    EstadoTramite.EN_REVISION,
    EstadoTramite.INGRESADO,
  ],
  [AccionMovimiento.RESPONDER_INTERVENCION_EXTERNA]: [EstadoTramite.ESPERANDO_EXTERNO],
  [AccionMovimiento.APROBAR]: [EstadoTramite.EN_REVISION],
  [AccionMovimiento.RECHAZAR]: [EstadoTramite.EN_REVISION],
  [AccionMovimiento.CANCELAR]: [
    EstadoTramite.BORRADOR,
    EstadoTramite.INGRESADO,
    EstadoTramite.EN_REVISION,
    EstadoTramite.OBSERVADO,
    EstadoTramite.ESPERANDO_EXTERNO,
    EstadoTramite.ESPERANDO_INTERNO,
  ],
  [AccionMovimiento.CERRAR]: [
    EstadoTramite.APROBADO,
    EstadoTramite.RECHAZADO,
    EstadoTramite.CANCELADO,
  ],
};

/** ¿La acción es legal desde el estado dado? */
export function puedeTransicionar(estado: EstadoTramite, accion: AccionMovimiento): boolean {
  return TRANSICIONES[accion].includes(estado);
}
