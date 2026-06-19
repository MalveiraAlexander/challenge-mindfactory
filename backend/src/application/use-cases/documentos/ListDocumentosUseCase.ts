import { Inject, Injectable } from '@nestjs/common';
import {
  TRAMITE_REPOSITORY,
  TramiteRepository,
} from '../../../domain/repositories/TramiteRepository';
import {
  DOCUMENTO_REPOSITORY,
  DocumentoRepository,
  DocumentoModel,
} from '../../../domain/repositories';
import { Actor } from '../../../domain/value-objects/Actor';
import { VisibilidadComentario } from '../../../domain/shared/enums';
import { AuthorizationPolicy } from '../../../domain/services/AuthorizationPolicy';
import { NotFoundError } from '../../../domain/shared/errors';

@Injectable()
export class ListDocumentosUseCase {
  constructor(
    @Inject(TRAMITE_REPOSITORY) private readonly tramites: TramiteRepository,
    @Inject(DOCUMENTO_REPOSITORY) private readonly documentos: DocumentoRepository,
  ) {}

  async execute(tramiteId: string, actor: Actor): Promise<DocumentoModel[]> {
    const tramite = await this.tramites.findById(tramiteId);
    if (!tramite) throw new NotFoundError('Tramite', tramiteId);
    AuthorizationPolicy.assertPuedeVer(actor, tramite);

    const visibles = actor.esExterno
      ? [VisibilidadComentario.EXTERNA, VisibilidadComentario.TODOS]
      : [VisibilidadComentario.INTERNA, VisibilidadComentario.EXTERNA, VisibilidadComentario.TODOS];

    return this.documentos.listByTramite(tramiteId, visibles);
  }
}
