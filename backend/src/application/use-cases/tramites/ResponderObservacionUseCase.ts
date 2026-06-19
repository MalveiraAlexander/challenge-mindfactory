import { Injectable } from '@nestjs/common';
import { Actor } from '../../../domain/value-objects/Actor';
import { TransitionUseCase } from './TransitionUseCase';

@Injectable()
export class ResponderObservacionUseCase extends TransitionUseCase {
  execute(tramiteId: string, actor: Actor, comentario: string): Promise<void> {
    return this.run(tramiteId, actor, (t) => t.responderObservacion(actor, comentario));
  }
}
