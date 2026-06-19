import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { InternalAuthGuard, Roles, RolesGuard } from '../auth/guards';
import { CurrentActor } from '../auth/decorators';
import { Actor } from '../../../domain/value-objects/Actor';
import { RolInterno } from '../../../domain/shared/enums';
import {
  CreateAreaDto,
  UpdateAreaDto,
  CreateTipoTramiteDto,
  UpdateTipoTramiteDto,
} from '../dto/config.dto';
import {
  ListAreasUseCase,
  CreateAreaUseCase,
  UpdateAreaUseCase,
} from '../../../application/use-cases/config/AreaUseCases';
import {
  CreateTipoTramiteUseCase,
  UpdateTipoTramiteUseCase,
} from '../../../application/use-cases/config/TipoTramiteUseCases';

/** Configuración: lectura para cualquier interno; escritura solo ADMIN. */
@ApiTags('configuracion')
@ApiBearerAuth()
@UseGuards(InternalAuthGuard, RolesGuard)
@Controller()
export class ConfigController {
  constructor(
    private readonly listAreas: ListAreasUseCase,
    private readonly createArea: CreateAreaUseCase,
    private readonly updateArea: UpdateAreaUseCase,
    private readonly createTipo: CreateTipoTramiteUseCase,
    private readonly updateTipo: UpdateTipoTramiteUseCase,
  ) {}

  @Get('areas')
  @ApiOperation({ summary: 'Lista áreas.' })
  areas(@Query('soloActivas') soloActivas?: string) {
    return this.listAreas.execute(soloActivas === 'true');
  }

  @Post('areas')
  @Roles(RolInterno.ADMIN)
  @ApiOperation({ summary: 'Crea un área (ADMIN).' })
  newArea(@Body() dto: CreateAreaDto, @CurrentActor() actor: Actor) {
    return this.createArea.execute(dto, actor);
  }

  @Put('areas/:id')
  @Roles(RolInterno.ADMIN)
  @ApiOperation({ summary: 'Actualiza un área (ADMIN).' })
  editArea(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateAreaDto,
    @CurrentActor() actor: Actor,
  ) {
    return this.updateArea.execute(id, dto, actor);
  }

  // GET /tipos-tramite vive en CatalogoController (accesible también al portal externo).

  @Post('tipos-tramite')
  @Roles(RolInterno.ADMIN)
  @ApiOperation({ summary: 'Crea un tipo de trámite (ADMIN).' })
  newTipo(@Body() dto: CreateTipoTramiteDto, @CurrentActor() actor: Actor) {
    return this.createTipo.execute(dto, actor);
  }

  @Put('tipos-tramite/:id')
  @Roles(RolInterno.ADMIN)
  @ApiOperation({ summary: 'Actualiza un tipo de trámite (ADMIN).' })
  editTipo(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateTipoTramiteDto,
    @CurrentActor() actor: Actor,
  ) {
    return this.updateTipo.execute(id, dto, actor);
  }
}
