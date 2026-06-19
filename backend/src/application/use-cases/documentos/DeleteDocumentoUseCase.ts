import { Inject, Injectable } from '@nestjs/common';
import {
  TRAMITE_REPOSITORY,
  TramiteRepository,
} from '../../../domain/repositories/TramiteRepository';
import { DOCUMENTO_REPOSITORY, DocumentoRepository } from '../../../domain/repositories';
import { STORAGE, Storage } from '../../ports';
import { Actor } from '../../../domain/value-objects/Actor';
import { RolInterno } from '../../../domain/shared/enums';
import { AuthorizationError, NotFoundError } from '../../../domain/shared/errors';

/** Borra un adjunto: solo el autor del documento o un ADMIN. */
@Injectable()
export class DeleteDocumentoUseCase {
  constructor(
    @Inject(TRAMITE_REPOSITORY) private readonly tramites: TramiteRepository,
    @Inject(DOCUMENTO_REPOSITORY) private readonly documentos: DocumentoRepository,
    @Inject(STORAGE) private readonly storage: Storage,
  ) {}

  async execute(tramiteId: string, documentoId: string, actor: Actor): Promise<void> {
    const tramite = await this.tramites.findById(tramiteId);
    if (!tramite) throw new NotFoundError('Tramite', tramiteId);

    const doc = await this.documentos.findById(documentoId);
    if (!doc || doc.tramiteId !== tramiteId) throw new NotFoundError('Documento', documentoId);

    const esAutor = doc.subidoPorId === actor.id;
    if (!esAutor && !actor.tieneRol(RolInterno.ADMIN)) {
      throw new AuthorizationError('No puede eliminar este documento.');
    }

    await this.documentos.delete(documentoId);
    await this.storage.remove(doc.storageKey);
  }
}
