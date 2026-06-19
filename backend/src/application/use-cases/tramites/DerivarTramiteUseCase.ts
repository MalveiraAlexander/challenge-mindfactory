import { Injectable } from '@nestjs/common';
import { Actor } from '../../../domain/value-objects/Actor';
import { TransitionUseCase } from './TransitionUseCase';

@Injectable()
export class DerivarTramiteUseCase extends TransitionUseCase {
  execute(
    tramiteId: string,
    actor: Actor,
    areaDestinoId: string,
    comentario?: string,
  ): Promise<void> {
    return this.run(tramiteId, actor, (t) => t.derivar(actor, areaDestinoId, comentario));
  }
}
