import { ArgumentsHost, Catch, ExceptionFilter, HttpException, Logger } from '@nestjs/common';
import { FastifyReply } from 'fastify';
import {
  AuthorizationError,
  BusinessRuleViolationError,
  ConflictError,
  DomainError,
  NotFoundError,
  ValidationError,
} from '../../../domain/shared/errors';

/**
 * Manejo centralizado de excepciones. Traduce errores de dominio a códigos HTTP:
 *   422 reglas de negocio / validación · 403 autorización · 404 inexistente · 409 conflicto.
 * Deja pasar las HttpException de Nest (p.ej. 401 de los guards, 400 de ValidationPipe).
 */
@Catch()
export class DomainExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger('Exception');

  catch(exception: unknown, host: ArgumentsHost): void {
    const reply = host.switchToHttp().getResponse<FastifyReply>();
    const { status, code, message, details } = this.resolve(exception);

    if (status >= 500) {
      this.logger.error(exception instanceof Error ? exception.stack : String(exception));
    }

    reply.status(status).send({
      statusCode: status,
      code,
      message,
      details,
      timestamp: new Date().toISOString(),
    });
  }

  private resolve(exception: unknown): {
    status: number;
    code: string;
    message: string;
    details?: unknown;
  } {
    if (exception instanceof BusinessRuleViolationError || exception instanceof ValidationError) {
      return {
        status: 422,
        code: (exception as BusinessRuleViolationError).rule ?? 'business_rule_violation',
        message: exception.message,
      };
    }
    if (exception instanceof AuthorizationError) {
      return { status: 403, code: 'forbidden', message: exception.message };
    }
    if (exception instanceof NotFoundError) {
      return { status: 404, code: 'not_found', message: exception.message };
    }
    if (exception instanceof ConflictError) {
      return { status: 409, code: 'conflict', message: exception.message };
    }
    if (exception instanceof HttpException) {
      const res = exception.getResponse();
      if (typeof res === 'string') {
        return { status: exception.getStatus(), code: 'http_error', message: res };
      }
      const obj = res as { message?: unknown; code?: string; details?: unknown };
      const message = obj.message ?? exception.message;
      return {
        status: exception.getStatus(),
        // Respeta el code/details estructurados (p. ej. validation_error con el mapa de campos).
        code: obj.code ?? 'http_error',
        message: Array.isArray(message) ? message.join('; ') : String(message),
        details: obj.details,
      };
    }
    if (exception instanceof DomainError) {
      return { status: 422, code: 'domain_error', message: exception.message };
    }
    return { status: 500, code: 'internal_error', message: 'Error interno del servidor.' };
  }
}
