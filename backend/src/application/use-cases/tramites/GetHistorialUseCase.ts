import { Inject, Injectable } from '@nestjs/common';
import {
  TRAMITE_REPOSITORY,
  TramiteRepository,
} from '../../../domain/repositories/TramiteRepository';
import {
  MOVIMIENTO_REPOSITORY,
  MovimientoRepository,
  MovimientoModel,
} from '../../../domain/repositories';
import { Actor } from '../../../domain/value-objects/Actor';
import { AuthorizationPolicy } from '../../../domain/services/AuthorizationPolicy';
import { NotFoundError } from '../../../domain/shared/errors';

/** Historial (timeline) de un trámite, accesible a quien puede ver el trámite. */
@Injectable()
export class GetHistorialUseCase {
  constructor(
    @Inject(TRAMITE_REPOSITORY) private readonly tramites: TramiteRepository,
    @Inject(MOVIMIENTO_REPOSITORY) private readonly movimientos: MovimientoRepository,
  ) {}

  async execute(tramiteId: string, actor: Actor): Promise<MovimientoModel[]> {
    const tramite = await this.tramites.findById(tramiteId);
    if (!tramite) throw new NotFoundError('Tramite', tramiteId);
    AuthorizationPolicy.assertPuedeVer(actor, tramite);
    return this.movimientos.listByTramite(tramiteId);
  }
}
