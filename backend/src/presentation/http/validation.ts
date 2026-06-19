import { BadRequestException, ValidationError } from '@nestjs/common';

/**
 * Traduce los errores de class-validator (en inglés y técnicos) a mensajes
 * amigables en español, de forma GLOBAL (sin tener que anotar cada DTO).
 * Devuelve un BadRequestException con:
 *   - message: resumen legible (lo muestra el snackbar del frontend)
 *   - details: { campo: mensaje } (el frontend lo mapea a los campos de Formik)
 */

const FIELD_LABELS: Record<string, string> = {
  tipoTramiteId: 'El tipo de trámite',
  areaDestinoId: 'El área destino',
  areaInicialId: 'El área inicial',
  usuarioExternoId: 'El usuario externo',
  usuarioAsignadoId: 'El usuario asignado',
  titulo: 'El título',
  descripcion: 'La descripción',
  origen: 'El origen',
  prioridad: 'La prioridad',
  estado: 'El estado',
  email: 'El email',
  password: 'La contraseña',
  nombre: 'El nombre',
  documento: 'El documento',
  organizacion: 'La organización',
  token: 'El enlace',
  comentario: 'El comentario',
  mensaje: 'El mensaje',
  visibilidad: 'La visibilidad',
  codigo: 'El código',
  slaHoras: 'El SLA (horas)',
  nombreArchivo: 'El nombre del archivo',
  mimeType: 'El tipo de archivo',
  contentBase64: 'El contenido del archivo',
  activa: 'El estado activo',
  activo: 'El estado activo',
  requiereExterno: 'El campo "requiere externo"',
  permiteInicioExterno: 'El campo "permite inicio externo"',
  page: 'La página',
  pageSize: 'El tamaño de página',
};

function label(prop: string): string {
  return FIELD_LABELS[prop] ?? `El campo "${prop}"`;
}

function translate(constraintKey: string, prop: string): string {
  const l = label(prop);
  switch (constraintKey) {
    case 'isUuid':
      return `${l} no es válido.`;
    case 'isNotEmpty':
    case 'isString':
      return `${l} es obligatorio.`;
    case 'isEmail':
      return 'El email no es válido.';
    case 'isEnum':
      return `${l} tiene un valor no permitido.`;
    case 'isInt':
    case 'isNumber':
    case 'min':
    case 'max':
      return `${l} debe ser un número válido.`;
    case 'maxLength':
      return `${l} es demasiado largo.`;
    case 'minLength':
      return `${l} es demasiado corto.`;
    case 'isBase64':
      return 'El archivo adjunto no es válido.';
    case 'isBoolean':
      return `${l} debe ser verdadero o falso.`;
    default:
      // p. ej. whitelistValidation ("should not exist")
      return constraintKey === 'whitelistValidation'
        ? `${l} no está permitido.`
        : `${l} no es válido.`;
  }
}

function collect(
  errors: ValidationError[],
  acc: Record<string, string> = {},
): Record<string, string> {
  for (const e of errors) {
    if (e.constraints) {
      const firstKey = Object.keys(e.constraints)[0];
      acc[e.property] = translate(firstKey, e.property);
    }
    if (e.children?.length) collect(e.children, acc);
  }
  return acc;
}

export function validationExceptionFactory(errors: ValidationError[]): BadRequestException {
  const fieldErrors = collect(errors);
  const messages = Object.values(fieldErrors);
  return new BadRequestException({
    statusCode: 400,
    code: 'validation_error',
    message: messages.length ? messages.join(' · ') : 'Datos inválidos.',
    details: fieldErrors,
  });
}
