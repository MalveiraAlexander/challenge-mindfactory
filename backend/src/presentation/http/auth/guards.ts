import {
  CanActivate,
  ExecutionContext,
  Injectable,
  SetMetadata,
  UnauthorizedException,
  ForbiddenException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { FastifyRequest } from 'fastify';
import { TOKEN_SERVICE, TokenService } from '../../../application/ports';
import { Inject } from '@nestjs/common';
import { RolInterno } from '../../../domain/shared/enums';
import { InternalSession, ExternalSession } from '../../../application/ports';

export interface AuthedRequest extends FastifyRequest {
  internalUser?: InternalSession;
  externalUser?: ExternalSession;
}

function extractBearer(req: FastifyRequest): string | null {
  const header = req.headers['authorization'];
  if (!header || Array.isArray(header)) return null;
  const [scheme, token] = header.split(' ');
  return scheme?.toLowerCase() === 'bearer' && token ? token : null;
}

/** Protege rutas internas: exige un JWT interno válido (identidad Entra ID emulada). */
@Injectable()
export class InternalAuthGuard implements CanActivate {
  constructor(@Inject(TOKEN_SERVICE) private readonly tokens: TokenService) {}

  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<AuthedRequest>();
    const token = extractBearer(req);
    if (!token) throw new UnauthorizedException('Falta el token de autenticación interno.');
    req.internalUser = this.tokens.verifyInternal(token); // lanza AuthorizationError(403) si inválido
    return true;
  }
}

/** Protege rutas externas: exige un JWT externo válido. Un token interno NO sirve aquí. */
@Injectable()
export class ExternalAuthGuard implements CanActivate {
  constructor(@Inject(TOKEN_SERVICE) private readonly tokens: TokenService) {}

  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<AuthedRequest>();
    const token = extractBearer(req);
    if (!token) throw new UnauthorizedException('Falta el token de autenticación externo.');
    req.externalUser = this.tokens.verifyExternal(token);
    return true;
  }
}

/**
 * Acepta CUALQUIERA de las dos identidades (interna o externa) para rutas compartidas
 * de trámites. El dominio decide después qué puede hacer cada actor. Si el token no es
 * válido para ninguno de los dos esquemas, rechaza con 401.
 */
@Injectable()
export class AnyAuthGuard implements CanActivate {
  constructor(@Inject(TOKEN_SERVICE) private readonly tokens: TokenService) {}

  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<AuthedRequest>();
    const token = extractBearer(req);
    if (!token) throw new UnauthorizedException('Falta el token de autenticación.');
    try {
      req.internalUser = this.tokens.verifyInternal(token);
      return true;
    } catch {
      /* intentar externo */
    }
    try {
      req.externalUser = this.tokens.verifyExternal(token);
      return true;
    } catch {
      throw new UnauthorizedException('Token inválido o expirado.');
    }
  }
}

export const ROLES_KEY = 'roles';
/** Restringe una ruta interna a ciertos roles. Usar junto con InternalAuthGuard. */
export const Roles = (...roles: RolInterno[]) => SetMetadata(ROLES_KEY, roles);

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<RolInterno[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!required || required.length === 0) return true;

    const req = context.switchToHttp().getRequest<AuthedRequest>();
    const rol = req.internalUser?.rol;
    if (!rol || !required.includes(rol)) {
      throw new ForbiddenException(`Requiere uno de los roles: ${required.join(', ')}.`);
    }
    return true;
  }
}
