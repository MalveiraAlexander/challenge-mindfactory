import { Tramite } from '../entities/Tramite';
import { Actor } from '../value-objects/Actor';
import { RolInterno } from '../shared/enums';
import { AuthorizationError } from '../shared/errors';

/**
 * Política de autorización de dominio (más allá de la transición en sí):
 *  - Externo: solo trámites en los que participa.
 *  - OPERADOR / SUPERVISOR: solo trámites de su área.
 *  - ADMIN / MESA_ENTRADA: todas las áreas.
 *  - AUDITOR: ve todo, no modifica.
 * Centralizar esto evita duplicar reglas en cada caso de uso.
 */
export class AuthorizationPolicy {
  /** ¿Puede el actor VER este trámite? */
  static puedeVer(actor: Actor, tramite: Tramite): boolean {
    if (actor.esExterno) {
      return tramite.usuarioExternoId === actor.id;
    }
    if (actor.tieneRol(RolInterno.ADMIN, RolInterno.AUDITOR, RolInterno.MESA_ENTRADA)) {
      return true;
    }
    // OPERADOR / SUPERVISOR: scope por área actual del trámite.
    return tramite.areaActualId === null || tramite.areaActualId === actor.areaId;
  }

  static assertPuedeVer(actor: Actor, tramite: Tramite): void {
    if (!this.puedeVer(actor, tramite)) {
      throw new AuthorizationError('No tiene permiso para ver este trámite.');
    }
  }

  /** ¿Puede el actor MODIFICAR (ejecutar acciones de workflow sobre) este trámite? */
  static assertPuedeOperar(actor: Actor, tramite: Tramite): void {
    if (actor.esInterno && actor.tieneRol(RolInterno.AUDITOR)) {
      throw new AuthorizationError('El rol AUDITOR es de solo lectura.');
    }
    if (!this.puedeVer(actor, tramite)) {
      throw new AuthorizationError('No tiene permiso para operar sobre este trámite.');
    }
  }
}
