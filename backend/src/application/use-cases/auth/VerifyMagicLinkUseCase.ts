import { Inject, Injectable } from '@nestjs/common';
import {
  USUARIO_EXTERNO_REPOSITORY,
  UsuarioExternoRepository,
  MAGIC_TOKEN_REPOSITORY,
  MagicTokenRepository,
} from '../../../domain/repositories';
import { CLOCK, Clock, ID_GENERATOR, IdGenerator, TOKEN_SERVICE, TokenService } from '../../ports';
import { EstadoExterno } from '../../../domain/shared/enums';
import { AuthorizationError, BusinessRuleViolationError } from '../../../domain/shared/errors';

export interface AuthResult {
  accessToken: string;
  usuario: { id: string; nombre: string; email: string; estado: EstadoExterno };
}

/**
 * Consume un magic link (un solo uso): valida hash/expiración, marca consumido,
 * activa al usuario si estaba pendiente y devuelve un JWT externo.
 */
@Injectable()
export class VerifyMagicLinkUseCase {
  constructor(
    @Inject(USUARIO_EXTERNO_REPOSITORY) private readonly externos: UsuarioExternoRepository,
    @Inject(MAGIC_TOKEN_REPOSITORY) private readonly magicTokens: MagicTokenRepository,
    @Inject(TOKEN_SERVICE) private readonly tokens: TokenService,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(ID_GENERATOR) private readonly ids: IdGenerator,
  ) {}

  async execute(rawToken: string): Promise<AuthResult> {
    if (!rawToken) throw new BusinessRuleViolationError('Token requerido.', 'token_requerido');

    const tokenHash = this.ids.hashToken(rawToken);
    const record = await this.magicTokens.findValidByHash(tokenHash);
    if (!record) throw new AuthorizationError('Enlace inválido o expirado.');

    const user = await this.externos.findById(record.usuarioId);
    if (!user) throw new AuthorizationError('Usuario no encontrado.');
    if (user.estado === EstadoExterno.BLOQUEADO) {
      throw new AuthorizationError('El usuario está bloqueado.');
    }

    await this.magicTokens.consume(record.id, this.clock.now());

    if (user.estado === EstadoExterno.PENDIENTE_VERIFICACION) {
      await this.externos.update(user.id, { estado: EstadoExterno.ACTIVO });
      user.estado = EstadoExterno.ACTIVO;
    }

    const accessToken = this.tokens.signExternal({ usuarioId: user.id, email: user.email });
    return {
      accessToken,
      usuario: { id: user.id, nombre: user.nombre, email: user.email, estado: user.estado },
    };
  }
}
