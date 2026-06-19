import { Inject, Injectable } from '@nestjs/common';
import {
  USUARIO_EXTERNO_REPOSITORY,
  UsuarioExternoRepository,
  UsuarioExternoModel,
} from '../../../domain/repositories';
import { NotFoundError } from '../../../domain/shared/errors';

@Injectable()
export class GetExternoMeUseCase {
  constructor(
    @Inject(USUARIO_EXTERNO_REPOSITORY) private readonly externos: UsuarioExternoRepository,
  ) {}

  async execute(usuarioId: string): Promise<Omit<UsuarioExternoModel, 'passwordHash'>> {
    const user = await this.externos.findById(usuarioId);
    if (!user) throw new NotFoundError('UsuarioExterno', usuarioId);
    const { passwordHash: _omit, ...rest } = user;
    return rest;
  }
}
