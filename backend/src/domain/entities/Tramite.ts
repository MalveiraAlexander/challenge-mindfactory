import {
  AccionMovimiento,
  ESTADOS_CERRABLES,
  EstadoTramite,
  OrigenTramite,
  Prioridad,
  RolInterno,
  TipoUsuario,
} from '../shared/enums';
import {
  AuthorizationError,
  BusinessRuleViolationError,
  InvalidTransitionError,
} from '../shared/errors';
import { Actor } from '../value-objects/Actor';
import { MovimientoDescriptor } from './MovimientoDescriptor';

export interface TramiteProps {
  id: string;
  numero: string;
  tipoTramiteId: string;
  titulo: string;
  descripcion: string;
  origen: OrigenTramite;
  estado: EstadoTramite;
  prioridad: Prioridad;
  areaActualId: string | null;
  usuarioAsignadoId: string | null;
  usuarioExternoId: string | null;
  creadoPorTipo: TipoUsuario;
  creadoPorId: string;
  fechaCreacion: Date;
  fechaActualizacion: Date;
  fechaCierre: Date | null;
  version: number;
}

/**
 * Agregado raíz del dominio BPM.
 *
 * Cada método de workflow:
 *  1. valida que la transición es legal desde el estado actual,
 *  2. valida reglas de negocio y autorización propias del dominio,
 *  3. muta el estado del agregado,
 *  4. devuelve un MovimientoDescriptor para que el caso de uso lo audite.
 *
 * Las reglas de negocio del enunciado viven aquí, fuera de los controllers.
 */
export class Tramite {
  private constructor(private props: TramiteProps) {}

  static fromPersistence(props: TramiteProps): Tramite {
    return new Tramite(props);
  }

  /** Crea un trámite nuevo en estado BORRADOR y devuelve el movimiento CREAR. */
  static crear(input: {
    id: string;
    numero: string;
    tipoTramiteId: string;
    titulo: string;
    descripcion: string;
    origen: OrigenTramite;
    prioridad: Prioridad;
    areaActualId: string | null;
    usuarioExternoId: string | null;
    actor: Actor;
    now: Date;
  }): { tramite: Tramite; movimiento: MovimientoDescriptor } {
    if (input.origen === OrigenTramite.INTERNO_EXTERNO && !input.usuarioExternoId) {
      throw new BusinessRuleViolationError(
        'Un trámite Interno→Externo debe vincularse a un usuario externo.',
        'externo_requerido',
      );
    }
    if (input.origen === OrigenTramite.EXTERNO_INTERNO && !input.actor.esExterno) {
      throw new AuthorizationError(
        'Solo un usuario externo puede iniciar un trámite Externo→Interno.',
      );
    }
    if (input.origen !== OrigenTramite.EXTERNO_INTERNO && !input.actor.esInterno) {
      throw new AuthorizationError('Solo un usuario interno puede iniciar este tipo de trámite.');
    }

    const tramite = new Tramite({
      id: input.id,
      numero: input.numero,
      tipoTramiteId: input.tipoTramiteId,
      titulo: input.titulo,
      descripcion: input.descripcion,
      origen: input.origen,
      estado: EstadoTramite.BORRADOR,
      prioridad: input.prioridad,
      areaActualId: input.areaActualId,
      usuarioAsignadoId: null,
      usuarioExternoId:
        input.origen === OrigenTramite.EXTERNO_INTERNO ? input.actor.id : input.usuarioExternoId,
      creadoPorTipo: input.actor.tipo,
      creadoPorId: input.actor.id,
      fechaCreacion: input.now,
      fechaActualizacion: input.now,
      fechaCierre: null,
      version: 0,
    });

    return {
      tramite,
      movimiento: tramite.movimiento(
        input.actor,
        AccionMovimiento.CREAR,
        null,
        EstadoTramite.BORRADOR,
      ),
    };
  }

  // ───────────────────────────── Acciones de workflow ────────────────────────

  /** BORRADOR → INGRESADO. Mesa de entrada / creador ingresa el trámite. */
  ingresar(actor: Actor, comentario?: string): MovimientoDescriptor {
    this.assertNoTerminal(AccionMovimiento.INGRESAR);
    this.assertFrom(AccionMovimiento.INGRESAR, EstadoTramite.BORRADOR);
    if (actor.esExterno && this.props.origen !== OrigenTramite.EXTERNO_INTERNO) {
      throw new AuthorizationError('Un usuario externo no puede ingresar este trámite.');
    }
    return this.transicionar(actor, AccionMovimiento.INGRESAR, EstadoTramite.INGRESADO, comentario);
  }

  /**
   * INGRESADO | ESPERANDO_INTERNO → EN_REVISION. Un operador interno toma el trámite.
   * Control de concurrencia: solo posible si no hay otro usuario ya asignado en revisión.
   */
  tomar(actor: Actor, comentario?: string): MovimientoDescriptor {
    this.assertNoTerminal(AccionMovimiento.TOMAR);
    this.assertInterno(actor, AccionMovimiento.TOMAR);
    this.assertFrom(
      AccionMovimiento.TOMAR,
      EstadoTramite.INGRESADO,
      EstadoTramite.ESPERANDO_INTERNO,
    );
    if (this.props.usuarioAsignadoId && this.props.estado === EstadoTramite.EN_REVISION) {
      throw new BusinessRuleViolationError(
        'El trámite ya fue tomado por otro usuario.',
        'tramite_ya_tomado',
      );
    }
    this.props.usuarioAsignadoId = actor.id;
    return this.transicionar(actor, AccionMovimiento.TOMAR, EstadoTramite.EN_REVISION, comentario);
  }

  /** Asignar el trámite a un operador. Solo SUPERVISOR/ADMIN. */
  asignar(actor: Actor, usuarioAsignadoId: string, comentario?: string): MovimientoDescriptor {
    this.assertNoTerminal(AccionMovimiento.ASIGNAR);
    this.assertRol(actor, AccionMovimiento.ASIGNAR, RolInterno.SUPERVISOR, RolInterno.ADMIN);
    this.assertFrom(
      AccionMovimiento.ASIGNAR,
      EstadoTramite.INGRESADO,
      EstadoTramite.EN_REVISION,
      EstadoTramite.ESPERANDO_INTERNO,
    );
    this.props.usuarioAsignadoId = usuarioAsignadoId;
    return this.transicionar(
      actor,
      AccionMovimiento.ASIGNAR,
      EstadoTramite.EN_REVISION,
      comentario,
    );
  }

  /** Derivar a otra área (Interno→Interno). Solo SUPERVISOR/ADMIN. EN_REVISION → EN_REVISION. */
  derivar(actor: Actor, areaDestinoId: string, comentario?: string): MovimientoDescriptor {
    this.assertNoTerminal(AccionMovimiento.DERIVAR);
    this.assertRol(actor, AccionMovimiento.DERIVAR, RolInterno.SUPERVISOR, RolInterno.ADMIN);
    this.assertFrom(AccionMovimiento.DERIVAR, EstadoTramite.EN_REVISION, EstadoTramite.INGRESADO);
    if (!areaDestinoId) {
      throw new BusinessRuleViolationError(
        'Debe indicar el área destino para derivar.',
        'area_destino_requerida',
      );
    }
    const areaAnterior = this.props.areaActualId;
    this.props.areaActualId = areaDestinoId;
    this.props.usuarioAsignadoId = null; // se libera para que otra área lo tome
    return this.movimientoConArea(
      actor,
      AccionMovimiento.DERIVAR,
      EstadoTramite.EN_REVISION,
      areaAnterior,
      areaDestinoId,
      comentario,
    );
  }

  /** EN_REVISION → OBSERVADO. Operador interno observa el trámite. */
  observar(actor: Actor, comentario: string): MovimientoDescriptor {
    this.assertNoTerminal(AccionMovimiento.OBSERVAR);
    this.assertInterno(actor, AccionMovimiento.OBSERVAR);
    this.assertFrom(AccionMovimiento.OBSERVAR, EstadoTramite.EN_REVISION);
    if (!comentario?.trim()) {
      throw new BusinessRuleViolationError(
        'La observación requiere un comentario.',
        'comentario_requerido',
      );
    }
    return this.transicionar(actor, AccionMovimiento.OBSERVAR, EstadoTramite.OBSERVADO, comentario);
  }

  /** OBSERVADO → INGRESADO. El externo (o creador) responde la observación. */
  responderObservacion(actor: Actor, comentario: string): MovimientoDescriptor {
    this.assertNoTerminal(AccionMovimiento.RESPONDER_OBSERVACION);
    this.assertFrom(AccionMovimiento.RESPONDER_OBSERVACION, EstadoTramite.OBSERVADO);
    this.assertParticipante(actor);
    return this.transicionar(
      actor,
      AccionMovimiento.RESPONDER_OBSERVACION,
      EstadoTramite.INGRESADO,
      comentario,
    );
  }

  /** EN_REVISION | INGRESADO → ESPERANDO_EXTERNO. Interno solicita intervención del externo. */
  solicitarIntervencionExterna(actor: Actor, comentario?: string): MovimientoDescriptor {
    this.assertNoTerminal(AccionMovimiento.SOLICITAR_INTERVENCION_EXTERNA);
    this.assertInterno(actor, AccionMovimiento.SOLICITAR_INTERVENCION_EXTERNA);
    this.assertFrom(
      AccionMovimiento.SOLICITAR_INTERVENCION_EXTERNA,
      EstadoTramite.EN_REVISION,
      EstadoTramite.INGRESADO,
    );
    if (!this.props.usuarioExternoId) {
      throw new BusinessRuleViolationError(
        'El trámite no tiene un usuario externo vinculado.',
        'externo_no_vinculado',
      );
    }
    return this.transicionar(
      actor,
      AccionMovimiento.SOLICITAR_INTERVENCION_EXTERNA,
      EstadoTramite.ESPERANDO_EXTERNO,
      comentario,
    );
  }

  /** ESPERANDO_EXTERNO → ESPERANDO_INTERNO. El externo responde el requerimiento. */
  responderIntervencionExterna(actor: Actor, comentario?: string): MovimientoDescriptor {
    this.assertNoTerminal(AccionMovimiento.RESPONDER_INTERVENCION_EXTERNA);
    if (!actor.esExterno) {
      throw new AuthorizationError(
        'Solo el usuario externo puede responder la intervención externa.',
      );
    }
    this.assertFrom(
      AccionMovimiento.RESPONDER_INTERVENCION_EXTERNA,
      EstadoTramite.ESPERANDO_EXTERNO,
    );
    this.assertParticipante(actor);
    return this.transicionar(
      actor,
      AccionMovimiento.RESPONDER_INTERVENCION_EXTERNA,
      EstadoTramite.ESPERANDO_INTERNO,
      comentario,
    );
  }

  /** EN_REVISION → APROBADO. */
  aprobar(actor: Actor, comentario?: string): MovimientoDescriptor {
    this.assertNoTerminal(AccionMovimiento.APROBAR);
    this.assertInterno(actor, AccionMovimiento.APROBAR);
    if (this.props.estado === EstadoTramite.BORRADOR) {
      throw new BusinessRuleViolationError(
        'No se puede aprobar un trámite en BORRADOR.',
        'no_aprobar_borrador',
      );
    }
    this.assertFrom(AccionMovimiento.APROBAR, EstadoTramite.EN_REVISION);
    return this.transicionar(actor, AccionMovimiento.APROBAR, EstadoTramite.APROBADO, comentario);
  }

  /** EN_REVISION → RECHAZADO. */
  rechazar(actor: Actor, comentario: string): MovimientoDescriptor {
    this.assertNoTerminal(AccionMovimiento.RECHAZAR);
    this.assertInterno(actor, AccionMovimiento.RECHAZAR);
    this.assertFrom(AccionMovimiento.RECHAZAR, EstadoTramite.EN_REVISION);
    if (!comentario?.trim()) {
      throw new BusinessRuleViolationError('El rechazo requiere un motivo.', 'motivo_requerido');
    }
    return this.transicionar(actor, AccionMovimiento.RECHAZAR, EstadoTramite.RECHAZADO, comentario);
  }

  /** Cualquier estado no terminal/no final → CANCELADO. */
  cancelar(actor: Actor, comentario?: string): MovimientoDescriptor {
    this.assertNoTerminal(AccionMovimiento.CANCELAR);
    if ([EstadoTramite.APROBADO, EstadoTramite.RECHAZADO].includes(this.props.estado)) {
      throw new InvalidTransitionError(this.props.estado, AccionMovimiento.CANCELAR);
    }
    return this.transicionar(actor, AccionMovimiento.CANCELAR, EstadoTramite.CANCELADO, comentario);
  }

  /** {APROBADO|RECHAZADO|CANCELADO} → CERRADO. */
  cerrar(actor: Actor, now: Date, comentario?: string): MovimientoDescriptor {
    this.assertInterno(actor, AccionMovimiento.CERRAR);
    if (!ESTADOS_CERRABLES.has(this.props.estado)) {
      throw new BusinessRuleViolationError(
        'Solo se puede cerrar un trámite aprobado, rechazado o cancelado.',
        'no_cerrable',
      );
    }
    this.props.fechaCierre = now;
    return this.transicionar(actor, AccionMovimiento.CERRAR, EstadoTramite.CERRADO, comentario);
  }

  // ──────────────────────────── Edición de metadatos ─────────────────────────

  actualizarDatos(input: { titulo?: string; descripcion?: string; prioridad?: Prioridad }): void {
    if (this.props.estado !== EstadoTramite.BORRADOR) {
      throw new BusinessRuleViolationError(
        'Solo se pueden editar los datos de un trámite en BORRADOR.',
        'solo_borrador_editable',
      );
    }
    if (input.titulo !== undefined) this.props.titulo = input.titulo;
    if (input.descripcion !== undefined) this.props.descripcion = input.descripcion;
    if (input.prioridad !== undefined) this.props.prioridad = input.prioridad;
  }

  // ─────────────────────────────── Invariantes ───────────────────────────────

  private assertNoTerminal(accion: AccionMovimiento): void {
    if (this.props.estado === EstadoTramite.CERRADO) {
      throw new InvalidTransitionError(this.props.estado, accion);
    }
  }

  private assertFrom(accion: AccionMovimiento, ...estados: EstadoTramite[]): void {
    if (!estados.includes(this.props.estado)) {
      throw new InvalidTransitionError(this.props.estado, accion);
    }
  }

  private assertInterno(actor: Actor, accion: AccionMovimiento): void {
    if (!actor.esInterno) {
      throw new AuthorizationError(`Un usuario externo no puede ejecutar la acción ${accion}.`);
    }
  }

  private assertRol(actor: Actor, accion: AccionMovimiento, ...roles: RolInterno[]): void {
    this.assertInterno(actor, accion);
    if (!actor.tieneRol(...roles)) {
      throw new AuthorizationError(
        `La acción ${accion} requiere uno de los roles: ${roles.join(', ')}.`,
      );
    }
  }

  /** El actor debe participar del trámite (externo dueño, o interno del área actual). */
  private assertParticipante(actor: Actor): void {
    if (actor.esExterno && this.props.usuarioExternoId !== actor.id) {
      throw new AuthorizationError('No participa de este trámite.');
    }
  }

  // ─────────────────────────── Helpers de transición ─────────────────────────

  private transicionar(
    actor: Actor,
    accion: AccionMovimiento,
    nuevoEstado: EstadoTramite,
    comentario?: string,
  ): MovimientoDescriptor {
    const anterior = this.props.estado;
    this.props.estado = nuevoEstado;
    return this.movimiento(actor, accion, anterior, nuevoEstado, comentario);
  }

  private movimiento(
    actor: Actor,
    accion: AccionMovimiento,
    estadoAnterior: EstadoTramite | null,
    estadoNuevo: EstadoTramite,
    comentario?: string,
  ): MovimientoDescriptor {
    return {
      estadoAnterior,
      estadoNuevo,
      areaAnteriorId: this.props.areaActualId,
      areaNuevaId: this.props.areaActualId,
      usuarioTipo: actor.tipo,
      usuarioId: actor.id,
      accion,
      comentario,
    };
  }

  private movimientoConArea(
    actor: Actor,
    accion: AccionMovimiento,
    estadoNuevo: EstadoTramite,
    areaAnteriorId: string | null,
    areaNuevaId: string | null,
    comentario?: string,
  ): MovimientoDescriptor {
    const estadoAnterior = this.props.estado;
    this.props.estado = estadoNuevo;
    return {
      estadoAnterior,
      estadoNuevo,
      areaAnteriorId,
      areaNuevaId,
      usuarioTipo: actor.tipo,
      usuarioId: actor.id,
      accion,
      comentario,
    };
  }

  // ───────────────────────────────── Getters ─────────────────────────────────

  get id(): string {
    return this.props.id;
  }
  get estado(): EstadoTramite {
    return this.props.estado;
  }
  get origen(): OrigenTramite {
    return this.props.origen;
  }
  get areaActualId(): string | null {
    return this.props.areaActualId;
  }
  get usuarioAsignadoId(): string | null {
    return this.props.usuarioAsignadoId;
  }
  get usuarioExternoId(): string | null {
    return this.props.usuarioExternoId;
  }
  get version(): number {
    return this.props.version;
  }
  get fechaCierre(): Date | null {
    return this.props.fechaCierre;
  }

  /** Snapshot inmutable para mappers/persistencia. */
  toSnapshot(): TramiteProps {
    return { ...this.props };
  }
}
