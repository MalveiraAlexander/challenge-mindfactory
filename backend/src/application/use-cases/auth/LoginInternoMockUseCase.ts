import { Inject, Injectable } from '@nestjs/common';
import { USUARIO_INTERNO_REPOSITORY, UsuarioInternoRepository } from '../../../domain/repositories';
import { TOKEN_SERVICE, TokenService } from '../../ports';
import { AuthorizationError } from '../../../domain/shared/errors';

/**
 * Login interno en MODO MOCK (emula Azure Entra ID). Recibe el email corporativo
 * (que representa el claim `preferred_username` de un id_token validado) y, si el
 * usuario interno está activo, emite el JWT interno propio del backend.
 *
 * En MODO AZURE real, este caso de uso se reemplaza por la validación del Bearer
 * token de Entra ID en el guard, mapeando `oid` -> usuario interno (ver docs).
 */
@Injectable()
export class LoginInternoMockUseCase {
  constructor(
    @Inject(USUARIO_INTERNO_REPOSITORY) private readonly internos: UsuarioInternoRepository,
    @Inject(TOKEN_SERVICE) private readonly tokens: TokenService,
  ) {}

  async execute(emailRaw: string): Promise<{
    accessToken: string;
    usuario: { id: string; nombre: string; email: string; rol: string; areaId: string };
  }> {
    const email = emailRaw.trim().toLowerCase();
    const user = await this.internos.findByEmail(email);
    if (!user || !user.activo) throw new AuthorizationError('Usuario interno inválido o inactivo.');

    const accessToken = this.tokens.signInternal({
      usuarioId: user.id,
      email: user.email,
      rol: user.rol,
      areaId: user.areaId,
    });
    return {
      accessToken,
      usuario: {
        id: user.id,
        nombre: user.nombre,
        email: user.email,
        rol: user.rol,
        areaId: user.areaId,
      },
    };
  }
}
