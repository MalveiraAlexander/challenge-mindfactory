import { Inject, Injectable } from '@nestjs/common';
import {
  TIPO_TRAMITE_REPOSITORY,
  TipoTramiteRepository,
  TipoTramiteModel,
} from '../../../domain/repositories';
import { Actor } from '../../../domain/value-objects/Actor';
import { RolInterno } from '../../../domain/shared/enums';
import { AuthorizationError, BusinessRuleViolationError } from '../../../domain/shared/errors';

export interface TipoTramiteInput {
  codigo: string;
  nombre: string;
  descripcion?: string | null;
  activo?: boolean;
  requiereExterno?: boolean;
  permiteInicioExterno?: boolean;
  slaHoras: number;
  areaInicialId?: string | null;
}

@Injectable()
export class ListTiposTramiteUseCase {
  constructor(@Inject(TIPO_TRAMITE_REPOSITORY) private readonly tipos: TipoTramiteRepository) {}
  execute(soloActivos?: boolean): Promise<TipoTramiteModel[]> {
    return this.tipos.list(soloActivos);
  }
}

@Injectable()
export class CreateTipoTramiteUseCase {
  constructor(@Inject(TIPO_TRAMITE_REPOSITORY) private readonly tipos: TipoTramiteRepository) {}
  execute(input: TipoTramiteInput, actor: Actor): Promise<TipoTramiteModel> {
    assertAdmin(actor);
    validar(input);
    return this.tipos.create({
      codigo: input.codigo,
      nombre: input.nombre,
      descripcion: input.descripcion ?? null,
      activo: input.activo ?? true,
      requiereExterno: input.requiereExterno ?? false,
      permiteInicioExterno: input.permiteInicioExterno ?? false,
      slaHoras: input.slaHoras,
      areaInicialId: input.areaInicialId ?? null,
    });
  }
}

@Injectable()
export class UpdateTipoTramiteUseCase {
  constructor(@Inject(TIPO_TRAMITE_REPOSITORY) private readonly tipos: TipoTramiteRepository) {}
  execute(id: string, input: Partial<TipoTramiteInput>, actor: Actor): Promise<TipoTramiteModel> {
    assertAdmin(actor);
    if (input.slaHoras !== undefined && input.slaHoras <= 0) {
      throw new BusinessRuleViolationError('El SLA debe ser mayor a cero.', 'sla_invalido');
    }
    return this.tipos.update(id, input);
  }
}

function assertAdmin(actor: Actor): void {
  if (!actor.tieneRol(RolInterno.ADMIN)) {
    throw new AuthorizationError('Solo un ADMIN puede configurar tipos de trámite.');
  }
}

function validar(input: TipoTramiteInput): void {
  if (input.slaHoras <= 0) {
    throw new BusinessRuleViolationError('El SLA debe ser mayor a cero.', 'sla_invalido');
  }
}
