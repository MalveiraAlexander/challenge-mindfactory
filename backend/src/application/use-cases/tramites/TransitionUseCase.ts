import { Inject, Injectable } from '@nestjs/common';
import {
  TRAMITE_REPOSITORY,
  TramiteRepository,
} from '../../../domain/repositories/TramiteRepository';
import { CLOCK, Clock } from '../../ports';
import { Actor } from '../../../domain/value-objects/Actor';
import { Tramite } from '../../../domain/entities/Tramite';
import { MovimientoDescriptor } from '../../../domain/entities/MovimientoDescriptor';
import { AuthorizationPolicy } from '../../../domain/services/AuthorizationPolicy';
import { ConflictError, NotFoundError } from '../../../domain/shared/errors';

/**
 * Base de los casos de uso de transición de workflow. Encapsula el patrón común:
 *  cargar agregado → autorizar → ejecutar operación de dominio → persistir atómicamente
 *  con control de concurrencia optimista. Las subclases solo aportan la operación.
 */
@Injectable()
export abstract class TransitionUseCase {
  constructor(
    @Inject(TRAMITE_REPOSITORY) protected readonly tramites: TramiteRepository,
    @Inject(CLOCK) protected readonly clock: Clock,
  ) {}

  protected async run(
    tramiteId: string,
    actor: Actor,
    op: (tramite: Tramite, now: Date) => MovimientoDescriptor,
  ): Promise<void> {
    const tramite = await this.tramites.findById(tramiteId);
    if (!tramite) throw new NotFoundError('Tramite', tramiteId);

    AuthorizationPolicy.assertPuedeOperar(actor, tramite);

    const expectedVersion = tramite.version;
    const movimiento = op(tramite, this.clock.now());

    const persisted = await this.tramites.saveTransition(tramite, expectedVersion, movimiento);
    if (!persisted) {
      throw new ConflictError(
        'El trámite fue modificado por otro usuario. Reintente la operación.',
      );
    }
  }
}
