import { ValidationError } from '@nestjs/common';
import { validationExceptionFactory } from '../../src/presentation/http/validation';

function err(property: string, constraint: string): ValidationError {
  return { property, constraints: { [constraint]: 'english message' } } as ValidationError;
}

describe('validationExceptionFactory — mensajes amigables en español', () => {
  it('traduce isUuid/isNotEmpty con etiquetas de campo conocidas', () => {
    const ex = validationExceptionFactory([
      err('tipoTramiteId', 'isUuid'),
      err('titulo', 'isNotEmpty'),
      err('areaDestinoId', 'isUuid'),
    ]);
    const res = ex.getResponse() as {
      code: string;
      message: string;
      details: Record<string, string>;
    };

    expect(res.code).toBe('validation_error');
    expect(res.details.tipoTramiteId).toBe('El tipo de trámite no es válido.');
    expect(res.details.titulo).toBe('El título es obligatorio.');
    expect(res.details.areaDestinoId).toBe('El área destino no es válido.');
    expect(res.message).toContain('El tipo de trámite no es válido.');
    // No filtra los mensajes técnicos en inglés.
    expect(res.message).not.toContain('must be a UUID');
  });

  it('email y enum tienen mensajes propios', () => {
    const ex = validationExceptionFactory([err('email', 'isEmail'), err('origen', 'isEnum')]);
    const res = ex.getResponse() as { details: Record<string, string> };
    expect(res.details.email).toBe('El email no es válido.');
    expect(res.details.origen).toBe('El origen tiene un valor no permitido.');
  });

  it('campos desconocidos usan un fallback genérico en español', () => {
    const ex = validationExceptionFactory([err('fooBar', 'isString')]);
    const res = ex.getResponse() as { details: Record<string, string> };
    expect(res.details.fooBar).toBe('El campo "fooBar" es obligatorio.');
  });
});
