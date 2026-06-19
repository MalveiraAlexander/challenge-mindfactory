import { Inject, Injectable } from '@nestjs/common';
import {
  TRAMITE_REPOSITORY,
  TramiteRepository,
} from '../../../domain/repositories/TramiteRepository';
import {
  TIPO_TRAMITE_REPOSITORY,
  TipoTramiteRepository,
  AREA_REPOSITORY,
  AreaRepository,
  USUARIO_EXTERNO_REPOSITORY,
  UsuarioExternoRepository,
} from '../../../domain/repositories';
import { CLOCK, Clock, ID_GENERATOR, IdGenerator } from '../../ports';
import { Actor } from '../../../domain/value-objects/Actor';
import { Tramite } from '../../../domain/entities/Tramite';
import { OrigenTramite, Prioridad } from '../../../domain/shared/enums';
import { BusinessRuleViolationError, NotFoundError } from '../../../domain/shared/errors';

export interface CreateTramiteCommand {
  tipoTramiteId: string;
  titulo: string;
  descripcion: string;
  origen: OrigenTramite;
  prioridad?: Prioridad;
  areaDestinoId?: string | null;
  usuarioExternoId?: string | null;
}

@Injectable()
export class CreateTramiteUseCase {
  constructor(
    @Inject(TRAMITE_REPOSITORY) private readonly tramites: TramiteRepository,
    @Inject(TIPO_TRAMITE_REPOSITORY) private readonly tipos: TipoTramiteRepository,
    @Inject(AREA_REPOSITORY) private readonly areas: AreaRepository,
    @Inject(USUARIO_EXTERNO_REPOSITORY) private readonly externos: UsuarioExternoRepository,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(ID_GENERATOR) private readonly ids: IdGenerator,
  ) {}

  async execute(cmd: CreateTramiteCommand, actor: Actor): Promise<string> {
    const tipo = await this.tipos.findById(cmd.tipoTramiteId);
    if (!tipo) throw new NotFoundError('TipoTramite', cmd.tipoTramiteId);
    if (!tipo.activo) {
      throw new BusinessRuleViolationError('El tipo de trámite no está activo.', 'tipo_inactivo');
    }

    // Reglas de tipo según origen.
    if (cmd.origen === OrigenTramite.EXTERNO_INTERNO && !tipo.permiteInicioExterno) {
      throw new BusinessRuleViolationError(
        'Este tipo de trámite no permite inicio externo.',
        'inicio_externo_no_permitido',
      );
    }
    if (cmd.origen === OrigenTramite.INTERNO_EXTERNO && !tipo.requiereExterno) {
      throw new BusinessRuleViolationError(
        'Este tipo de trámite no contempla intervención externa.',
        'no_requiere_externo',
      );
    }

    // Área del trámite: gana la elección explícita del usuario; si no, el área inicial
    // del tipo; si tampoco, el área del actor interno.
    const areaActualId =
      cmd.areaDestinoId ?? tipo.areaInicialId ?? (actor.esInterno ? actor.areaId : null);
    if (cmd.origen === OrigenTramite.INTERNO_INTERNO && !areaActualId) {
      throw new BusinessRuleViolationError(
        'Un trámite Interno→Interno debe tener área destino.',
        'area_destino_requerida',
      );
    }
    if (areaActualId) {
      const area = await this.areas.findById(areaActualId);
      if (!area) throw new NotFoundError('Area', areaActualId);
    }

    // Validar vínculo externo para Interno→Externo.
    let usuarioExternoId = cmd.usuarioExternoId ?? null;
    if (cmd.origen === OrigenTramite.INTERNO_EXTERNO) {
      if (!usuarioExternoId) {
        throw new BusinessRuleViolationError(
          'Debe vincular un usuario externo.',
          'externo_requerido',
        );
      }
      const externo = await this.externos.findById(usuarioExternoId);
      if (!externo) throw new NotFoundError('UsuarioExterno', usuarioExternoId);
    }
    if (actor.esExterno) usuarioExternoId = actor.id;

    const now = this.clock.now();
    const numero = await this.tramites.nextNumero(now);

    const { tramite, movimiento } = Tramite.crear({
      id: this.ids.uuid(),
      numero,
      tipoTramiteId: tipo.id,
      titulo: cmd.titulo,
      descripcion: cmd.descripcion,
      origen: cmd.origen,
      prioridad: cmd.prioridad ?? Prioridad.MEDIA,
      areaActualId,
      usuarioExternoId,
      actor,
      now,
    });

    await this.tramites.createWithMovimiento(tramite, movimiento);
    return tramite.id;
  }
}
