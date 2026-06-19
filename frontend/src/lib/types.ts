// Domain types mirroring the backend API contract.

export type Origen = 'INTERNO_INTERNO' | 'INTERNO_EXTERNO' | 'EXTERNO_INTERNO';

export type EstadoTramite =
  | 'BORRADOR'
  | 'INGRESADO'
  | 'EN_REVISION'
  | 'OBSERVADO'
  | 'ESPERANDO_EXTERNO'
  | 'ESPERANDO_INTERNO'
  | 'APROBADO'
  | 'RECHAZADO'
  | 'CANCELADO'
  | 'CERRADO';

export type Prioridad = 'BAJA' | 'MEDIA' | 'ALTA' | 'URGENTE';

export type RolInterno = 'ADMIN' | 'MESA_ENTRADA' | 'OPERADOR' | 'SUPERVISOR' | 'AUDITOR';

export type EstadoExterno = 'PENDIENTE_VERIFICACION' | 'ACTIVO' | 'BLOQUEADO';

export type Visibilidad = 'INTERNA' | 'EXTERNA' | 'TODOS';

export type Accion =
  | 'CREAR'
  | 'INGRESAR'
  | 'TOMAR'
  | 'ASIGNAR'
  | 'DERIVAR'
  | 'OBSERVAR'
  | 'RESPONDER_OBSERVACION'
  | 'SOLICITAR_INTERVENCION_EXTERNA'
  | 'RESPONDER_INTERVENCION_EXTERNA'
  | 'APROBAR'
  | 'RECHAZAR'
  | 'CANCELAR'
  | 'CERRAR';

export interface InternalUser {
  id: string;
  nombre: string;
  email: string;
  rol: RolInterno;
  areaId?: string | null;
}

export interface ExternalUser {
  id: string;
  nombre: string;
  email: string;
  estado?: EstadoExterno;
}

/** Resultado del directorio de usuarios externos (búsqueda dinámica). */
export interface ExternalUserOption {
  id: string;
  nombre: string;
  email: string;
  documento: string;
  organizacion: string | null;
  estado?: EstadoExterno;
}

export interface Tramite {
  id: string;
  numero: string;
  tipoTramiteId: string;
  tipoTramiteNombre: string;
  titulo: string;
  descripcion: string;
  origen: Origen;
  estado: EstadoTramite;
  prioridad: Prioridad;
  areaActualId: string | null;
  areaActualNombre: string | null;
  usuarioAsignadoId: string | null;
  usuarioAsignadoNombre: string | null;
  usuarioExternoId: string | null;
  usuarioExternoNombre: string | null;
  creadoPorTipo: string;
  slaHoras: number | null;
  slaVencido: boolean;
  fechaCreacion: string;
  fechaActualizacion: string;
  fechaCierre: string | null;
  version: number;
}

export interface TramiteListResponse {
  items: Tramite[];
  total: number;
  page: number;
  pageSize: number;
}

export interface Movimiento {
  id: string;
  tramiteId: string;
  estadoAnterior: EstadoTramite | null;
  estadoNuevo: EstadoTramite;
  areaAnteriorNombre: string | null;
  areaNuevaNombre: string | null;
  usuarioTipo: string;
  usuarioId: string;
  accion: Accion;
  comentario: string | null;
  fecha: string;
}

export interface Comentario {
  id: string;
  tramiteId: string;
  mensaje: string;
  visibilidad: Visibilidad;
  autorTipo: string;
  autorId: string;
  fecha: string;
}

export interface Documento {
  id: string;
  tramiteId: string;
  nombreArchivo: string;
  mimeType: string;
  size: number;
  visibilidad: Visibilidad;
  subidoPorTipo: string;
  subidoPorId: string;
  fechaCarga: string;
}

export interface Area {
  id: string;
  nombre: string;
  codigo: string;
  activa: boolean;
}

export interface TipoTramite {
  id: string;
  codigo: string;
  nombre: string;
  descripcion: string | null;
  activo: boolean;
  requiereExterno: boolean;
  permiteInicioExterno: boolean;
  slaHoras: number;
  areaInicialId: string | null;
}

export interface DashboardData {
  porEstado: Record<string, number>;
  porOrigen: Record<string, number>;
  vencidosPorSla: number;
  promedioResolucionHoras: number;
  porArea: { areaId: string; areaNombre: string; cantidad: number }[];
  ultimosMovimientos: Movimiento[];
}

export interface ApiError {
  statusCode: number;
  code: string;
  message: string;
  details?: Record<string, string> | unknown;
  timestamp: string;
}
