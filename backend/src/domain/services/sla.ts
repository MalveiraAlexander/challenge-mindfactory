import { EstadoTramite } from '../shared/enums';

/** Estados en los que el SLA ya no corre (resueltos o terminales). */
const ESTADOS_SIN_SLA: ReadonlySet<EstadoTramite> = new Set([
  EstadoTramite.APROBADO,
  EstadoTramite.RECHAZADO,
  EstadoTramite.CANCELADO,
  EstadoTramite.CERRADO,
]);

/**
 * Cálculo de SLA: un trámite está vencido si sigue en curso y transcurrieron más
 * de `slaHoras` desde su creación. Función pura para poder testearla sin DB.
 */
export function slaVencido(
  estado: EstadoTramite,
  fechaCreacion: Date,
  slaHoras: number,
  now: Date = new Date(),
): boolean {
  if (ESTADOS_SIN_SLA.has(estado)) return false;
  return now.getTime() > fechaCreacion.getTime() + slaHoras * 3600 * 1000;
}
