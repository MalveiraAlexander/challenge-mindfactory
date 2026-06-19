import { Inject, Injectable } from '@nestjs/common';
import {
  DASHBOARD_REPOSITORY,
  DashboardRepository,
  DashboardData,
} from '../../../domain/repositories';
import { Actor } from '../../../domain/value-objects/Actor';
import { RolInterno } from '../../../domain/shared/enums';

/**
 * Dashboard operativo interno. OPERADOR/SUPERVISOR ven su área; ADMIN/AUDITOR/MESA todo.
 */
@Injectable()
export class GetDashboardUseCase {
  constructor(@Inject(DASHBOARD_REPOSITORY) private readonly dashboard: DashboardRepository) {}

  execute(actor: Actor): Promise<DashboardData> {
    const limitarArea =
      actor.rol &&
      ![RolInterno.ADMIN, RolInterno.AUDITOR, RolInterno.MESA_ENTRADA].includes(actor.rol);
    return this.dashboard.build({ areaId: limitarArea ? (actor.areaId ?? undefined) : undefined });
  }
}
