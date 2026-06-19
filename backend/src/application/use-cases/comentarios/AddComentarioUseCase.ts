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
import { CLOCK, Clock, ID_GENERATOR, IdGenerator } from '../../ports';
import { Actor } from '../../../domain/value-objects/Actor';
import { VisibilidadComentario } from '../../../domain/shared/enums';
import { AuthorizationPolicy } from '../../../domain/services/AuthorizationPolicy';
import { BusinessRuleViolationError, NotFoundError } from '../../../domain/shared/errors';

@Injectable()
export class AddComentarioUseCase {
  constructor(
    @Inject(TRAMITE_REPOSITORY) private readonly tramites: TramiteRepository,
    @Inject(COMENTARIO_REPOSITORY) private readonly comentarios: ComentarioRepository,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(ID_GENERATOR) private readonly ids: IdGenerator,
  ) {}

  async execute(
    tramiteId: string,
    actor: Actor,
    mensaje: string,
    visibilidad: VisibilidadComentario,
  ): Promise<ComentarioModel> {
    const tramite = await this.tramites.findById(tramiteId);
    if (!tramite) throw new NotFoundError('Tramite', tramiteId);
    AuthorizationPolicy.assertPuedeVer(actor, tramite);

    // Un externo no puede crear comentarios internos.
    if (actor.esExterno && visibilidad === VisibilidadComentario.INTERNA) {
      throw new BusinessRuleViolationError(
        'Un usuario externo no puede crear comentarios internos.',
        'externo_sin_comentario_interno',
      );
    }
    if (!mensaje?.trim()) {
      throw new BusinessRuleViolationError(
        'El comentario no puede estar vacío.',
        'mensaje_requerido',
      );
    }

    return this.comentarios.create({
      id: this.ids.uuid(),
      tramiteId,
      mensaje,
      visibilidad,
      autorTipo: actor.tipo,
      autorId: actor.id,
      fecha: this.clock.now(),
    } as ComentarioModel & { fecha: Date });
  }
}
