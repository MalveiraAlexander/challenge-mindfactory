import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { TokenService, InternalSession, ExternalSession } from '../../application/ports';
import { RolInterno, TipoUsuario } from '../../domain/shared/enums';
import { AuthorizationError } from '../../domain/shared/errors';

/**
 * Emite y valida JWT SEPARADOS por tipo de identidad. Cada tipo usa su propio
 * secreto, de modo que un token externo jamás puede validar como interno ni viceversa.
 */
@Injectable()
export class JwtTokenService implements TokenService {
  constructor(
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  signInternal(payload: {
    usuarioId: string;
    email: string;
    rol: RolInterno;
    areaId: string;
  }): string {
    return this.jwt.sign(
      {
        sub: payload.usuarioId,
        email: payload.email,
        rol: payload.rol,
        areaId: payload.areaId,
        typ: 'internal',
      },
      {
        secret: this.config.getOrThrow<string>('JWT_INTERNAL_SECRET'),
        expiresIn: this.config.get<string>('JWT_INTERNAL_EXPIRES_IN', '8h'),
      },
    );
  }

  verifyInternal(token: string): InternalSession {
    try {
      const p = this.jwt.verify<Record<string, unknown>>(token, {
        secret: this.config.getOrThrow<string>('JWT_INTERNAL_SECRET'),
      });
      if (p.typ !== 'internal') throw new Error('wrong token type');
      return {
        usuarioId: String(p.sub),
        email: String(p.email),
        rol: p.rol as RolInterno,
        areaId: String(p.areaId),
        tipo: TipoUsuario.INTERNO,
      };
    } catch {
      throw new AuthorizationError('Token interno inválido o expirado.');
    }
  }

  signExternal(payload: { usuarioId: string; email: string }): string {
    return this.jwt.sign(
      { sub: payload.usuarioId, email: payload.email, typ: 'external' },
      {
        secret: this.config.getOrThrow<string>('JWT_EXTERNAL_SECRET'),
        expiresIn: this.config.get<string>('JWT_EXTERNAL_EXPIRES_IN', '2h'),
      },
    );
  }

  verifyExternal(token: string): ExternalSession {
    try {
      const p = this.jwt.verify<Record<string, unknown>>(token, {
        secret: this.config.getOrThrow<string>('JWT_EXTERNAL_SECRET'),
      });
      if (p.typ !== 'external') throw new Error('wrong token type');
      return { usuarioId: String(p.sub), email: String(p.email), tipo: TipoUsuario.EXTERNO };
    } catch {
      throw new AuthorizationError('Token externo inválido o expirado.');
    }
  }
}
