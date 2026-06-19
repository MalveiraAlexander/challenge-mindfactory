import { Injectable } from '@nestjs/common';
import { Actor } from '../../../domain/value-objects/Actor';
import { TransitionUseCase } from './TransitionUseCase';

@Injectable()
export class AsignarTramiteUseCase extends TransitionUseCase {
  execute(
    tramiteId: string,
    actor: Actor,
    usuarioAsignadoId: string,
    comentario?: string,
  ): Promise<void> {
    return this.run(tramiteId, actor, (t) => t.asignar(actor, usuarioAsignadoId, comentario));
  }
}
