import {
  createParamDecorator,
  ExecutionContext,
  InternalServerErrorException,
} from '@nestjs/common';
import { AuthedRequest } from './guards';
import { Actor } from '../../../domain/value-objects/Actor';
import { InternalSession, ExternalSession } from '../../../application/ports';

/** Sesión interna ya validada por InternalAuthGuard. */
export const CurrentInternalUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): InternalSession => {
    const req = ctx.switchToHttp().getRequest<AuthedRequest>();
    if (!req.internalUser) throw new InternalServerErrorException('Sesión interna ausente.');
    return req.internalUser;
  },
);

/** Sesión externa ya validada por ExternalAuthGuard. */
export const CurrentExternalUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): ExternalSession => {
    const req = ctx.switchToHttp().getRequest<AuthedRequest>();
    if (!req.externalUser) throw new InternalServerErrorException('Sesión externa ausente.');
    return req.externalUser;
  },
);

/**
 * Construye el Actor de dominio a partir de cualquiera de las dos sesiones presentes.
 * Permite que los casos de uso de workflow sean agnósticos al tipo de identidad.
 */
export const CurrentActor = createParamDecorator((_data: unknown, ctx: ExecutionContext): Actor => {
  const req = ctx.switchToHttp().getRequest<AuthedRequest>();
  if (req.internalUser) {
    return Actor.interno(req.internalUser.usuarioId, req.internalUser.rol, req.internalUser.areaId);
  }
  if (req.externalUser) {
    return Actor.externo(req.externalUser.usuarioId);
  }
  throw new InternalServerErrorException('No hay sesión en la request.');
});
