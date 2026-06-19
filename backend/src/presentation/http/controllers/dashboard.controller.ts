import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { InternalAuthGuard } from '../auth/guards';
import { CurrentActor } from '../auth/decorators';
import { Actor } from '../../../domain/value-objects/Actor';
import { GetDashboardUseCase } from '../../../application/use-cases/dashboard/GetDashboardUseCase';

@ApiTags('dashboard')
@ApiBearerAuth()
@UseGuards(InternalAuthGuard)
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboardUC: GetDashboardUseCase) {}

  @Get()
  @ApiOperation({ summary: 'Métricas operativas (interno).' })
  get(@CurrentActor() actor: Actor) {
    return this.dashboardUC.execute(actor);
  }
}
