import { Inject, Injectable } from '@nestjs/common';
import {
  USUARIO_INTERNO_REPOSITORY,
  UsuarioInternoRepository,
  UsuarioInternoModel,
} from '../../../domain/repositories';
import { NotFoundError } from '../../../domain/shared/errors';

@Injectable()
export class GetInternoMeUseCase {
  constructor(
    @Inject(USUARIO_INTERNO_REPOSITORY) private readonly internos: UsuarioInternoRepository,
  ) {}

  async execute(usuarioId: string): Promise<UsuarioInternoModel> {
    const user = await this.internos.findById(usuarioId);
    if (!user) throw new NotFoundError('UsuarioInterno', usuarioId);
    return user;
  }
}
