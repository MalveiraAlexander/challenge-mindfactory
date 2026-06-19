import { AccionMovimiento, EstadoTramite, TipoUsuario } from '../shared/enums';

/**
 * Descripción de una transición producida por un método del agregado Tramite.
 * El caso de uso lo persiste como MovimientoTramite dentro de la misma transacción.
 * Modelar la transición como dato (y no como efecto) mantiene el dominio puro y testeable.
 */
export interface MovimientoDescriptor {
  estadoAnterior: EstadoTramite | null;
  estadoNuevo: EstadoTramite;
  areaAnteriorId: string | null;
  areaNuevaId: string | null;
  usuarioTipo: TipoUsuario;
  usuarioId: string;
  accion: AccionMovimiento;
  comentario?: string;
}
