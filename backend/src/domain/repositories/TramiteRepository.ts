import { EstadoTramite, OrigenTramite, Prioridad } from '../shared/enums';
import { Tramite } from '../entities/Tramite';
import { MovimientoDescriptor } from '../entities/MovimientoDescriptor';

/** Token de inyección del repositorio del agregado Tramite. */
export const TRAMITE_REPOSITORY = Symbol('TramiteRepository');

export interface TramiteFiltros {
  estado?: EstadoTramite;
  origen?: OrigenTramite;
  prioridad?: Prioridad;
  areaActualId?: string;
  usuarioExternoId?: string;
  tipoTramiteId?: string;
  desde?: Date;
  hasta?: Date;
  texto?: string;
  page?: number;
  pageSize?: number;
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

/** Vista enriquecida del trámite para listados/detalle (incluye joins de lectura). */
export interface TramiteView {
  tramite: Tramite;
  numero: string;
  titulo: string;
  descripcion: string;
  prioridad: Prioridad;
  tipoTramiteNombre: string;
  areaActualNombre: string | null;
  usuarioAsignadoNombre: string | null;
  usuarioExternoNombre: string | null;
  slaHoras: number;
  fechaCreacion: Date;
  fechaActualizacion: Date;
  fechaCierre: Date | null;
  slaVencido: boolean;
}

/**
 * Puerto de persistencia del agregado Tramite. La implementación Prisma vive en
 * infraestructura; el dominio/aplicación dependen solo de esta interfaz.
 */
export interface TramiteRepository {
  nextNumero(now: Date): Promise<string>;
  findById(id: string): Promise<Tramite | null>;
  findViewById(id: string): Promise<TramiteView | null>;
  list(filtros: TramiteFiltros): Promise<PaginatedResult<TramiteView>>;

  /** Inserta un trámite nuevo junto con su primer movimiento (atómico). */
  createWithMovimiento(tramite: Tramite, movimiento: MovimientoDescriptor): Promise<void>;

  /**
   * Persiste una transición de forma atómica con control de concurrencia optimista:
   * actualiza solo si `version` coincide, incrementa `version` y agrega el movimiento.
   * Devuelve false si la versión no coincidió (otro proceso modificó el trámite).
   */
  saveTransition(
    tramite: Tramite,
    expectedVersion: number,
    movimiento: MovimientoDescriptor,
  ): Promise<boolean>;

  delete(id: string): Promise<void>;
}
