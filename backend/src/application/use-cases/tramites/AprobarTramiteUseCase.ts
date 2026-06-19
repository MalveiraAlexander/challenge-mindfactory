import { Injectable } from '@nestjs/common';
import { Actor } from '../../../domain/value-objects/Actor';
import { TransitionUseCase } from './TransitionUseCase';

@Injectable()
export class AprobarTramiteUseCase extends TransitionUseCase {
  execute(tramiteId: string, actor: Actor, comentario?: string): Promise<void> {
    return this.run(tramiteId, actor, (t) => t.aprobar(actor, comentario));
  }
}
