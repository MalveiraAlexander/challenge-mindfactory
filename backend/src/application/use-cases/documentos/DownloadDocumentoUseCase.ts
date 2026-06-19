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
import { STORAGE, Storage } from '../../ports';
import { Actor } from '../../../domain/value-objects/Actor';
import { VisibilidadComentario } from '../../../domain/shared/enums';
import { AuthorizationPolicy } from '../../../domain/services/AuthorizationPolicy';
import { AuthorizationError, NotFoundError } from '../../../domain/shared/errors';

@Injectable()
export class DownloadDocumentoUseCase {
  constructor(
    @Inject(TRAMITE_REPOSITORY) private readonly tramites: TramiteRepository,
    @Inject(DOCUMENTO_REPOSITORY) private readonly documentos: DocumentoRepository,
    @Inject(STORAGE) private readonly storage: Storage,
  ) {}

  async execute(
    tramiteId: string,
    documentoId: string,
    actor: Actor,
  ): Promise<{ doc: DocumentoModel; content: Buffer }> {
    const tramite = await this.tramites.findById(tramiteId);
    if (!tramite) throw new NotFoundError('Tramite', tramiteId);
    AuthorizationPolicy.assertPuedeVer(actor, tramite);

    const doc = await this.documentos.findById(documentoId);
    if (!doc || doc.tramiteId !== tramiteId) throw new NotFoundError('Documento', documentoId);

    if (actor.esExterno && doc.visibilidad === VisibilidadComentario.INTERNA) {
      throw new AuthorizationError('No tiene permiso para ver este documento.');
    }

    const content = await this.storage.read(doc.storageKey);
    return { doc, content };
  }
}
