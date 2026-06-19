import {
  EstadoExterno,
  RolInterno,
  VisibilidadComentario,
  TipoUsuario,
  AccionMovimiento,
  EstadoTramite,
} from '../shared/enums';

// Re-exporta el puerto y token del agregado Tramite para tener un único barrel.
export * from './TramiteRepository';

// ───────────────────────────── Tokens de inyección ──────────────────────────
// Símbolos usados por el contenedor de Nest para resolver implementaciones.
export const MOVIMIENTO_REPOSITORY = Symbol('MovimientoRepository');
export const COMENTARIO_REPOSITORY = Symbol('ComentarioRepository');
export const DOCUMENTO_REPOSITORY = Symbol('DocumentoRepository');
export const TIPO_TRAMITE_REPOSITORY = Symbol('TipoTramiteRepository');
export const AREA_REPOSITORY = Symbol('AreaRepository');
export const USUARIO_INTERNO_REPOSITORY = Symbol('UsuarioInternoRepository');
export const USUARIO_EXTERNO_REPOSITORY = Symbol('UsuarioExternoRepository');
export const MAGIC_TOKEN_REPOSITORY = Symbol('MagicTokenRepository');
export const DASHBOARD_REPOSITORY = Symbol('DashboardRepository');

// ───────────────────────────── Modelos de lectura ───────────────────────────

export interface AreaModel {
  id: string;
  nombre: string;
  codigo: string;
  activa: boolean;
}

export interface TipoTramiteModel {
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

export interface UsuarioInternoModel {
  id: string;
  nombre: string;
  email: string;
  areaId: string;
  rol: RolInterno;
  azureObjectId: string | null;
  activo: boolean;
}

export interface UsuarioExternoModel {
  id: string;
  nombre: string;
  email: string;
  documento: string;
  organizacion: string | null;
  estado: EstadoExterno;
  passwordHash: string | null;
  fechaAlta: Date;
}

export interface ComentarioModel {
  id: string;
  tramiteId: string;
  mensaje: string;
  visibilidad: VisibilidadComentario;
  autorTipo: TipoUsuario;
  autorId: string;
  fecha: Date;
}

export interface DocumentoModel {
  id: string;
  tramiteId: string;
  nombreArchivo: string;
  mimeType: string;
  size: number;
  storageKey: string;
  visibilidad: VisibilidadComentario;
  subidoPorTipo: TipoUsuario;
  subidoPorId: string;
  fechaCarga: Date;
}

export interface MovimientoModel {
  id: string;
  tramiteId: string;
  estadoAnterior: EstadoTramite | null;
  estadoNuevo: EstadoTramite;
  areaAnteriorId: string | null;
  areaNuevaId: string | null;
  areaAnteriorNombre: string | null;
  areaNuevaNombre: string | null;
  usuarioTipo: TipoUsuario;
  usuarioId: string;
  accion: AccionMovimiento;
  comentario: string | null;
  fecha: Date;
}

// ───────────────────────────── Interfaces ───────────────────────────────────

export interface AreaRepository {
  list(soloActivas?: boolean): Promise<AreaModel[]>;
  findById(id: string): Promise<AreaModel | null>;
  create(input: Omit<AreaModel, 'id'>): Promise<AreaModel>;
  update(id: string, input: Partial<Omit<AreaModel, 'id'>>): Promise<AreaModel>;
}

export interface TipoTramiteRepository {
  list(soloActivos?: boolean): Promise<TipoTramiteModel[]>;
  findById(id: string): Promise<TipoTramiteModel | null>;
  create(input: Omit<TipoTramiteModel, 'id'>): Promise<TipoTramiteModel>;
  update(id: string, input: Partial<Omit<TipoTramiteModel, 'id'>>): Promise<TipoTramiteModel>;
}

export interface UsuarioInternoRepository {
  findById(id: string): Promise<UsuarioInternoModel | null>;
  findByEmail(email: string): Promise<UsuarioInternoModel | null>;
  findByAzureObjectId(oid: string): Promise<UsuarioInternoModel | null>;
}

export interface UsuarioExternoRepository {
  findById(id: string): Promise<UsuarioExternoModel | null>;
  findByEmail(email: string): Promise<UsuarioExternoModel | null>;
  create(input: Omit<UsuarioExternoModel, 'id' | 'fechaAlta'>): Promise<UsuarioExternoModel>;
  update(id: string, input: Partial<UsuarioExternoModel>): Promise<UsuarioExternoModel>;
  /** Búsqueda dinámica por nombre/email/documento/organización (para vincular externos). */
  search(query: string | undefined, limit: number): Promise<UsuarioExternoModel[]>;
}

export interface MagicTokenRepository {
  create(input: {
    usuarioId: string;
    tokenHash: string;
    purpose: string;
    expiresAt: Date;
  }): Promise<void>;
  findValidByHash(
    tokenHash: string,
  ): Promise<{ id: string; usuarioId: string; purpose: string } | null>;
  consume(id: string, now: Date): Promise<void>;
}

export interface ComentarioRepository {
  create(input: Omit<ComentarioModel, 'id' | 'fecha'> & { fecha: Date }): Promise<ComentarioModel>;
  listByTramite(
    tramiteId: string,
    visibilidades: VisibilidadComentario[],
  ): Promise<ComentarioModel[]>;
}

export interface DocumentoRepository {
  create(
    input: Omit<DocumentoModel, 'id' | 'fechaCarga'> & { fechaCarga: Date },
  ): Promise<DocumentoModel>;
  listByTramite(
    tramiteId: string,
    visibilidades: VisibilidadComentario[],
  ): Promise<DocumentoModel[]>;
  findById(id: string): Promise<DocumentoModel | null>;
  delete(id: string): Promise<void>;
}

export interface MovimientoRepository {
  listByTramite(tramiteId: string): Promise<MovimientoModel[]>;
}

export interface DashboardData {
  porEstado: Record<string, number>;
  porOrigen: Record<string, number>;
  vencidosPorSla: number;
  promedioResolucionHoras: number | null;
  porArea: { areaId: string; areaNombre: string; cantidad: number }[];
  ultimosMovimientos: MovimientoModel[];
}

export interface DashboardRepository {
  build(scope: { areaId?: string }): Promise<DashboardData>;
}
