import { Inject, Injectable } from '@nestjs/common';
import {
  TRAMITE_REPOSITORY,
  TramiteRepository,
  TramiteFiltros,
  TramiteView,
  PaginatedResult,
} from '../../../domain/repositories/TramiteRepository';
import { Actor } from '../../../domain/value-objects/Actor';
import { RolInterno } from '../../../domain/shared/enums';

/**
 * Lista trámites aplicando el scope de visibilidad del actor ANTES de filtrar:
 *  - externo: solo los suyos.
 *  - OPERADOR/SUPERVISOR: solo su área.
 *  - ADMIN/AUDITOR/MESA_ENTRADA: todas las áreas.
 * El scope se inyecta como filtro forzado para que el repositorio no devuelva de más.
 */
@Injectable()
export class ListTramitesUseCase {
  constructor(@Inject(TRAMITE_REPOSITORY) private readonly tramites: TramiteRepository) {}

  execute(filtros: TramiteFiltros, actor: Actor): Promise<PaginatedResult<TramiteView>> {
    const scoped: TramiteFiltros = { ...filtros };

    if (actor.esExterno) {
      scoped.usuarioExternoId = actor.id;
    } else if (
      actor.rol &&
      ![RolInterno.ADMIN, RolInterno.AUDITOR, RolInterno.MESA_ENTRADA].includes(actor.rol)
    ) {
      scoped.areaActualId = actor.areaId ?? undefined;
    }

    return this.tramites.list(scoped);
  }
}
