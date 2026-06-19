import { Inject, Injectable } from '@nestjs/common';
import { USUARIO_EXTERNO_REPOSITORY, UsuarioExternoRepository } from '../../../domain/repositories';
import { PASSWORD_HASHER, PasswordHasher, TOKEN_SERVICE, TokenService } from '../../ports';
import { EstadoExterno } from '../../../domain/shared/enums';
import { AuthorizationError } from '../../../domain/shared/errors';
import { AuthResult } from './VerifyMagicLinkUseCase';

/**
 * Login con contraseña (mecanismo alternativo al magic link, para usuarios que
 * la definieron en el registro). El magic link sigue siendo el método primario.
 */
@Injectable()
export class LoginExternoPasswordUseCase {
  constructor(
    @Inject(USUARIO_EXTERNO_REPOSITORY) private readonly externos: UsuarioExternoRepository,
    @Inject(PASSWORD_HASHER) private readonly hasher: PasswordHasher,
    @Inject(TOKEN_SERVICE) private readonly tokens: TokenService,
  ) {}

  async execute(emailRaw: string, password: string): Promise<AuthResult> {
    const email = emailRaw.trim().toLowerCase();
    const user = await this.externos.findByEmail(email);
    if (!user || !user.passwordHash) throw new AuthorizationError('Credenciales inválidas.');
    if (user.estado === EstadoExterno.BLOQUEADO) throw new AuthorizationError('Usuario bloqueado.');
    if (user.estado === EstadoExterno.PENDIENTE_VERIFICACION) {
      throw new AuthorizationError('Debe verificar su email con el enlace enviado.');
    }

    const ok = await this.hasher.compare(password, user.passwordHash);
    if (!ok) throw new AuthorizationError('Credenciales inválidas.');

    const accessToken = this.tokens.signExternal({ usuarioId: user.id, email: user.email });
    return {
      accessToken,
      usuario: { id: user.id, nombre: user.nombre, email: user.email, estado: user.estado },
    };
  }
}
