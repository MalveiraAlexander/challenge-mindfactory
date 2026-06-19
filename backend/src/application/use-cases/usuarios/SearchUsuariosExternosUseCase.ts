import { Inject, Injectable } from '@nestjs/common';
import {
  USUARIO_EXTERNO_REPOSITORY,
  UsuarioExternoRepository,
  UsuarioExternoModel,
} from '../../../domain/repositories';

export type UsuarioExternoResumen = Omit<UsuarioExternoModel, 'passwordHash'>;

/**
 * Búsqueda dinámica de usuarios externos para que un interno los vincule al crear
 * un trámite Interno→Externo. Nunca expone el passwordHash y acota el límite.
 */
@Injectable()
export class SearchUsuariosExternosUseCase {
  constructor(
    @Inject(USUARIO_EXTERNO_REPOSITORY) private readonly externos: UsuarioExternoRepository,
  ) {}

  async execute(query: string | undefined, limit = 10): Promise<UsuarioExternoResumen[]> {
    const users = await this.externos.search(query, Math.min(Math.max(limit, 1), 25));
    return users.map(({ passwordHash: _omit, ...rest }) => rest);
  }
}
