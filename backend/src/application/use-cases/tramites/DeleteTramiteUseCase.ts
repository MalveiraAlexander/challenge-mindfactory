import { Inject, Injectable } from '@nestjs/common';
import {
  TRAMITE_REPOSITORY,
  TramiteRepository,
} from '../../../domain/repositories/TramiteRepository';
import { Actor } from '../../../domain/value-objects/Actor';
import { EstadoTramite, RolInterno } from '../../../domain/shared/enums';
import {
  AuthorizationError,
  BusinessRuleViolationError,
  NotFoundError,
} from '../../../domain/shared/errors';

/** Solo se permite borrar borradores (limpieza); el resto del histórico es inmutable. */
@Injectable()
export class DeleteTramiteUseCase {
  constructor(@Inject(TRAMITE_REPOSITORY) private readonly tramites: TramiteRepository) {}

  async execute(id: string, actor: Actor): Promise<void> {
    const tramite = await this.tramites.findById(id);
    if (!tramite) throw new NotFoundError('Tramite', id);

    const esCreador = tramite.usuarioExternoId === actor.id || actor.tieneRol(RolInterno.ADMIN);
    if (!esCreador && !actor.tieneRol(RolInterno.ADMIN)) {
      throw new AuthorizationError('No puede eliminar este trámite.');
    }
    if (tramite.estado !== EstadoTramite.BORRADOR) {
      throw new BusinessRuleViolationError(
        'Solo se pueden eliminar trámites en BORRADOR.',
        'solo_borrador_eliminable',
      );
    }
    await this.tramites.delete(id);
  }
}
