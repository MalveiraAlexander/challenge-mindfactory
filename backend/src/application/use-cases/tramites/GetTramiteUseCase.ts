import { Inject, Injectable } from '@nestjs/common';
import {
  TRAMITE_REPOSITORY,
  TramiteRepository,
  TramiteView,
} from '../../../domain/repositories/TramiteRepository';
import { Actor } from '../../../domain/value-objects/Actor';
import { AuthorizationPolicy } from '../../../domain/services/AuthorizationPolicy';
import { NotFoundError } from '../../../domain/shared/errors';

@Injectable()
export class GetTramiteUseCase {
  constructor(@Inject(TRAMITE_REPOSITORY) private readonly tramites: TramiteRepository) {}

  async execute(id: string, actor: Actor): Promise<TramiteView> {
    const view = await this.tramites.findViewById(id);
    if (!view) throw new NotFoundError('Tramite', id);
    AuthorizationPolicy.assertPuedeVer(actor, view.tramite);
    return view;
  }
}
