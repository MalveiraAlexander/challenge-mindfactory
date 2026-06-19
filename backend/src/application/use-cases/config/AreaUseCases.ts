import { Inject, Injectable } from '@nestjs/common';
import { AREA_REPOSITORY, AreaRepository, AreaModel } from '../../../domain/repositories';
import { Actor } from '../../../domain/value-objects/Actor';
import { RolInterno } from '../../../domain/shared/enums';
import { AuthorizationError } from '../../../domain/shared/errors';

export interface AreaInput {
  nombre: string;
  codigo: string;
  activa?: boolean;
}

/** Casos de uso de Áreas. La configuración es exclusiva de ADMIN. */
@Injectable()
export class ListAreasUseCase {
  constructor(@Inject(AREA_REPOSITORY) private readonly areas: AreaRepository) {}
  execute(soloActivas?: boolean): Promise<AreaModel[]> {
    return this.areas.list(soloActivas);
  }
}

@Injectable()
export class CreateAreaUseCase {
  constructor(@Inject(AREA_REPOSITORY) private readonly areas: AreaRepository) {}
  execute(input: AreaInput, actor: Actor): Promise<AreaModel> {
    assertAdmin(actor);
    return this.areas.create({
      nombre: input.nombre,
      codigo: input.codigo,
      activa: input.activa ?? true,
    });
  }
}

@Injectable()
export class UpdateAreaUseCase {
  constructor(@Inject(AREA_REPOSITORY) private readonly areas: AreaRepository) {}
  execute(id: string, input: Partial<AreaInput>, actor: Actor): Promise<AreaModel> {
    assertAdmin(actor);
    return this.areas.update(id, input);
  }
}

function assertAdmin(actor: Actor): void {
  if (!actor.tieneRol(RolInterno.ADMIN)) {
    throw new AuthorizationError('Solo un ADMIN puede configurar áreas.');
  }
}
