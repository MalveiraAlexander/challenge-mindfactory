/**
 * Enums del dominio. Son la fuente de verdad del negocio y NO dependen de Prisma.
 * Los valores coinciden (string-equal) con los enums Prisma para que el mapper
 * de infraestructura sea una conversión directa sin acoplar el dominio al ORM.
 */

export enum RolInterno {
  ADMIN = 'ADMIN',
  MESA_ENTRADA = 'MESA_ENTRADA',
  OPERADOR = 'OPERADOR',
  SUPERVISOR = 'SUPERVISOR',
  AUDITOR = 'AUDITOR',
}

export enum EstadoExterno {
  PENDIENTE_VERIFICACION = 'PENDIENTE_VERIFICACION',
  ACTIVO = 'ACTIVO',
  BLOQUEADO = 'BLOQUEADO',
}

export enum OrigenTramite {
  INTERNO_INTERNO = 'INTERNO_INTERNO',
  INTERNO_EXTERNO = 'INTERNO_EXTERNO',
  EXTERNO_INTERNO = 'EXTERNO_INTERNO',
}

export enum EstadoTramite {
  BORRADOR = 'BORRADOR',
  INGRESADO = 'INGRESADO',
  EN_REVISION = 'EN_REVISION',
  OBSERVADO = 'OBSERVADO',
  ESPERANDO_EXTERNO = 'ESPERANDO_EXTERNO',
  ESPERANDO_INTERNO = 'ESPERANDO_INTERNO',
  APROBADO = 'APROBADO',
  RECHAZADO = 'RECHAZADO',
  CANCELADO = 'CANCELADO',
  CERRADO = 'CERRADO',
}

export enum Prioridad {
  BAJA = 'BAJA',
  MEDIA = 'MEDIA',
  ALTA = 'ALTA',
  URGENTE = 'URGENTE',
}

export enum AccionMovimiento {
  CREAR = 'CREAR',
  INGRESAR = 'INGRESAR',
  TOMAR = 'TOMAR',
  ASIGNAR = 'ASIGNAR',
  DERIVAR = 'DERIVAR',
  OBSERVAR = 'OBSERVAR',
  RESPONDER_OBSERVACION = 'RESPONDER_OBSERVACION',
  SOLICITAR_INTERVENCION_EXTERNA = 'SOLICITAR_INTERVENCION_EXTERNA',
  RESPONDER_INTERVENCION_EXTERNA = 'RESPONDER_INTERVENCION_EXTERNA',
  APROBAR = 'APROBAR',
  RECHAZAR = 'RECHAZAR',
  CANCELAR = 'CANCELAR',
  CERRAR = 'CERRAR',
}

export enum TipoUsuario {
  INTERNO = 'INTERNO',
  EXTERNO = 'EXTERNO',
}

export enum VisibilidadComentario {
  INTERNA = 'INTERNA',
  EXTERNA = 'EXTERNA',
  TODOS = 'TODOS',
}

/** Estados terminales: el trámite no admite más transiciones de workflow. */
export const ESTADOS_TERMINALES: ReadonlySet<EstadoTramite> = new Set([EstadoTramite.CERRADO]);

/** Estados desde los cuales se permite cerrar. */
export const ESTADOS_CERRABLES: ReadonlySet<EstadoTramite> = new Set([
  EstadoTramite.APROBADO,
  EstadoTramite.RECHAZADO,
  EstadoTramite.CANCELADO,
]);
