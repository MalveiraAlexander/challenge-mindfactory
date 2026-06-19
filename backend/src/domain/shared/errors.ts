/**
 * Errores de dominio. La capa de presentación los mapea a códigos HTTP:
 *   BusinessRuleViolationError -> 422
 *   AuthorizationError         -> 403
 *   NotFoundError              -> 404
 *   ConflictError              -> 409
 *   ValidationError            -> 422
 * El dominio NUNCA conoce HTTP; solo lanza estos errores semánticos.
 */

export abstract class DomainError extends Error {
  constructor(message: string) {
    super(message);
    this.name = new.target.name;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

/** Violación de una regla de negocio (HTTP 422). */
export class BusinessRuleViolationError extends DomainError {
  constructor(
    message: string,
    public readonly rule?: string,
  ) {
    super(message);
  }
}

/** Transición de estado no permitida (subtipo de regla de negocio, 422). */
export class InvalidTransitionError extends BusinessRuleViolationError {
  constructor(from: string, action: string) {
    super(
      `No se puede ejecutar la acción "${action}" desde el estado "${from}".`,
      'invalid_transition',
    );
  }
}

/** Falta de permisos para la acción (HTTP 403). */
export class AuthorizationError extends DomainError {
  constructor(message = 'No autorizado para esta acción.') {
    super(message);
  }
}

/** Recurso inexistente (HTTP 404). */
export class NotFoundError extends DomainError {
  constructor(resource: string, id?: string) {
    super(id ? `${resource} con id "${id}" no encontrado.` : `${resource} no encontrado.`);
  }
}

/** Conflicto de concurrencia / unicidad (HTTP 409). */
export class ConflictError extends DomainError {
  constructor(message: string) {
    super(message);
  }
}

/** Datos inválidos a nivel de dominio (HTTP 422). */
export class ValidationError extends DomainError {
  constructor(message: string) {
    super(message);
  }
}
