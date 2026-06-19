import { Inject, Injectable } from '@nestjs/common';
import {
  TRAMITE_REPOSITORY,
  TramiteRepository,
} from '../../../domain/repositories/TramiteRepository';
import { CLOCK, Clock } from '../../ports';
import { Actor } from '../../../domain/value-objects/Actor';
import { Prioridad } from '../../../domain/shared/enums';
import { AccionMovimiento } from '../../../domain/shared/enums';
import { AuthorizationPolicy } from '../../../domain/services/AuthorizationPolicy';
import { NotFoundError } from '../../../domain/shared/errors';

export interface UpdateTramiteCommand {
  titulo?: string;
  descripcion?: string;
  prioridad?: Prioridad;
}

@Injectable()
export class UpdateTramiteUseCase {
  constructor(
    @Inject(TRAMITE_REPOSITORY) private readonly tramites: TramiteRepository,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(id: string, cmd: UpdateTramiteCommand, actor: Actor): Promise<void> {
    const tramite = await this.tramites.findById(id);
    if (!tramite) throw new NotFoundError('Tramite', id);
    AuthorizationPolicy.assertPuedeOperar(actor, tramite);

    const expected = tramite.version;
    tramite.actualizarDatos(cmd); // valida que esté en BORRADOR

    // Reutiliza el camino atómico; el movimiento documenta la edición sin cambiar estado.
    await this.tramites.saveTransition(tramite, expected, {
      estadoAnterior: tramite.estado,
      estadoNuevo: tramite.estado,
      areaAnteriorId: tramite.areaActualId,
      areaNuevaId: tramite.areaActualId,
      usuarioTipo: actor.tipo,
      usuarioId: actor.id,
      accion: AccionMovimiento.CREAR,
      comentario: 'Edición de datos del borrador',
    });
  }
}
