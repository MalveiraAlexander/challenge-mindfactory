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
import { CLOCK, Clock, ID_GENERATOR, IdGenerator, STORAGE, Storage } from '../../ports';
import { Actor } from '../../../domain/value-objects/Actor';
import { VisibilidadComentario } from '../../../domain/shared/enums';
import { AuthorizationPolicy } from '../../../domain/services/AuthorizationPolicy';
import { BusinessRuleViolationError, NotFoundError } from '../../../domain/shared/errors';

export interface AddDocumentoCommand {
  nombreArchivo: string;
  mimeType: string;
  content: Buffer;
  visibilidad?: VisibilidadComentario;
}

@Injectable()
export class AddDocumentoUseCase {
  constructor(
    @Inject(TRAMITE_REPOSITORY) private readonly tramites: TramiteRepository,
    @Inject(DOCUMENTO_REPOSITORY) private readonly documentos: DocumentoRepository,
    @Inject(STORAGE) private readonly storage: Storage,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(ID_GENERATOR) private readonly ids: IdGenerator,
  ) {}

  async execute(
    tramiteId: string,
    actor: Actor,
    cmd: AddDocumentoCommand,
  ): Promise<DocumentoModel> {
    const tramite = await this.tramites.findById(tramiteId);
    if (!tramite) throw new NotFoundError('Tramite', tramiteId);
    AuthorizationPolicy.assertPuedeVer(actor, tramite);

    const visibilidad = cmd.visibilidad ?? VisibilidadComentario.TODOS;
    if (actor.esExterno && visibilidad === VisibilidadComentario.INTERNA) {
      throw new BusinessRuleViolationError(
        'Un usuario externo no puede adjuntar documentos internos.',
        'externo_sin_documento_interno',
      );
    }

    const stored = await this.storage.save({
      filename: cmd.nombreArchivo,
      mimeType: cmd.mimeType,
      content: cmd.content,
    });

    return this.documentos.create({
      id: this.ids.uuid(),
      tramiteId,
      nombreArchivo: cmd.nombreArchivo,
      mimeType: cmd.mimeType,
      size: stored.size,
      storageKey: stored.storageKey,
      visibilidad,
      subidoPorTipo: actor.tipo,
      subidoPorId: actor.id,
      fechaCarga: this.clock.now(),
    } as DocumentoModel & { fechaCarga: Date });
  }
}
