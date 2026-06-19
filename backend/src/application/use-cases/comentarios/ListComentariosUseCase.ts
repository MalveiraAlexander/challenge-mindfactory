import { Inject, Injectable } from '@nestjs/common';
import {
  TRAMITE_REPOSITORY,
  TramiteRepository,
} from '../../../domain/repositories/TramiteRepository';
import {
  COMENTARIO_REPOSITORY,
  ComentarioRepository,
  ComentarioModel,
} from '../../../domain/repositories';
import { Actor } from '../../../domain/value-objects/Actor';
import { VisibilidadComentario } from '../../../domain/shared/enums';
import { AuthorizationPolicy } from '../../../domain/services/AuthorizationPolicy';
import { NotFoundError } from '../../../domain/shared/errors';

/** Devuelve comentarios respetando visibilidad: el externo nunca ve los INTERNA. */
@Injectable()
export class ListComentariosUseCase {
  constructor(
    @Inject(TRAMITE_REPOSITORY) private readonly tramites: TramiteRepository,
    @Inject(COMENTARIO_REPOSITORY) private readonly comentarios: ComentarioRepository,
  ) {}

  async execute(tramiteId: string, actor: Actor): Promise<ComentarioModel[]> {
    const tramite = await this.tramites.findById(tramiteId);
    if (!tramite) throw new NotFoundError('Tramite', tramiteId);
    AuthorizationPolicy.assertPuedeVer(actor, tramite);

    const visibles = actor.esExterno
      ? [VisibilidadComentario.EXTERNA, VisibilidadComentario.TODOS]
      : [VisibilidadComentario.INTERNA, VisibilidadComentario.EXTERNA, VisibilidadComentario.TODOS];

    return this.comentarios.listByTramite(tramiteId, visibles);
  }
}
