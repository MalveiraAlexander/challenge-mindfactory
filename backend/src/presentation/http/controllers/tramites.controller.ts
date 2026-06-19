import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AnyAuthGuard } from '../auth/guards';
import { CurrentActor } from '../auth/decorators';
import { Actor } from '../../../domain/value-objects/Actor';
import { CreateTramiteDto, ListTramitesQueryDto, UpdateTramiteDto } from '../dto/tramite.dto';
import {
  AsignarDto,
  DerivarDto,
  WorkflowComentarioDto,
  WorkflowMotivoDto,
} from '../dto/workflow.dto';
import { presentTramite } from '../presenters';

import { CreateTramiteUseCase } from '../../../application/use-cases/tramites/CreateTramiteUseCase';
import { GetTramiteUseCase } from '../../../application/use-cases/tramites/GetTramiteUseCase';
import { ListTramitesUseCase } from '../../../application/use-cases/tramites/ListTramitesUseCase';
import { UpdateTramiteUseCase } from '../../../application/use-cases/tramites/UpdateTramiteUseCase';
import { DeleteTramiteUseCase } from '../../../application/use-cases/tramites/DeleteTramiteUseCase';
import { GetHistorialUseCase } from '../../../application/use-cases/tramites/GetHistorialUseCase';
import { IngresarTramiteUseCase } from '../../../application/use-cases/tramites/IngresarTramiteUseCase';
import { TomarTramiteUseCase } from '../../../application/use-cases/tramites/TomarTramiteUseCase';
import { AsignarTramiteUseCase } from '../../../application/use-cases/tramites/AsignarTramiteUseCase';
import { DerivarTramiteUseCase } from '../../../application/use-cases/tramites/DerivarTramiteUseCase';
import { ObservarTramiteUseCase } from '../../../application/use-cases/tramites/ObservarTramiteUseCase';
import { ResponderObservacionUseCase } from '../../../application/use-cases/tramites/ResponderObservacionUseCase';
import { SolicitarIntervencionExternaUseCase } from '../../../application/use-cases/tramites/SolicitarIntervencionExternaUseCase';
import { ResponderIntervencionExternaUseCase } from '../../../application/use-cases/tramites/ResponderIntervencionExternaUseCase';
import { AprobarTramiteUseCase } from '../../../application/use-cases/tramites/AprobarTramiteUseCase';
import { RechazarTramiteUseCase } from '../../../application/use-cases/tramites/RechazarTramiteUseCase';
import { CancelarTramiteUseCase } from '../../../application/use-cases/tramites/CancelarTramiteUseCase';
import { CerrarTramiteUseCase } from '../../../application/use-cases/tramites/CerrarTramiteUseCase';

@ApiTags('tramites')
@ApiBearerAuth()
@UseGuards(AnyAuthGuard)
@Controller('tramites')
export class TramitesController {
  constructor(
    private readonly createUC: CreateTramiteUseCase,
    private readonly getUC: GetTramiteUseCase,
    private readonly listUC: ListTramitesUseCase,
    private readonly updateUC: UpdateTramiteUseCase,
    private readonly deleteUC: DeleteTramiteUseCase,
    private readonly historialUC: GetHistorialUseCase,
    private readonly ingresarUC: IngresarTramiteUseCase,
    private readonly tomarUC: TomarTramiteUseCase,
    private readonly asignarUC: AsignarTramiteUseCase,
    private readonly derivarUC: DerivarTramiteUseCase,
    private readonly observarUC: ObservarTramiteUseCase,
    private readonly respObsUC: ResponderObservacionUseCase,
    private readonly solIntUC: SolicitarIntervencionExternaUseCase,
    private readonly respIntUC: ResponderIntervencionExternaUseCase,
    private readonly aprobarUC: AprobarTramiteUseCase,
    private readonly rechazarUC: RechazarTramiteUseCase,
    private readonly cancelarUC: CancelarTramiteUseCase,
    private readonly cerrarUC: CerrarTramiteUseCase,
  ) {}

  // ───────────────────────────────── CRUD ───────────────────────────────────

  @Get()
  @ApiOperation({ summary: 'Lista trámites visibles para el actor (paginado + filtros).' })
  async list(@Query() query: ListTramitesQueryDto, @CurrentActor() actor: Actor) {
    const result = await this.listUC.execute(
      {
        estado: query.estado,
        origen: query.origen,
        prioridad: query.prioridad,
        areaActualId: query.areaActualId,
        texto: query.texto,
        desde: query.desde ? new Date(query.desde) : undefined,
        hasta: query.hasta ? new Date(query.hasta) : undefined,
        page: query.page,
        pageSize: query.pageSize,
      },
      actor,
    );
    return { ...result, items: result.items.map(presentTramite) };
  }

  @Get(':id')
  @ApiOperation({ summary: 'Detalle de un trámite.' })
  async get(@Param('id', ParseUUIDPipe) id: string, @CurrentActor() actor: Actor) {
    return presentTramite(await this.getUC.execute(id, actor));
  }

  @Post()
  @ApiOperation({ summary: 'Crea un trámite (BORRADOR).' })
  async create(@Body() dto: CreateTramiteDto, @CurrentActor() actor: Actor) {
    const id = await this.createUC.execute(dto, actor);
    return { id };
  }

  @Put(':id')
  @HttpCode(204)
  @ApiOperation({ summary: 'Edita datos de un trámite en BORRADOR.' })
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateTramiteDto,
    @CurrentActor() actor: Actor,
  ) {
    await this.updateUC.execute(id, dto, actor);
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiOperation({ summary: 'Elimina un trámite en BORRADOR.' })
  async remove(@Param('id', ParseUUIDPipe) id: string, @CurrentActor() actor: Actor) {
    await this.deleteUC.execute(id, actor);
  }

  @Get(':id/historial')
  @ApiOperation({ summary: 'Historial de movimientos (timeline).' })
  historial(@Param('id', ParseUUIDPipe) id: string, @CurrentActor() actor: Actor) {
    return this.historialUC.execute(id, actor);
  }

  // ───────────────────────────── Workflow ───────────────────────────────────

  @Post(':id/ingresar')
  @HttpCode(204)
  async ingresar(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: WorkflowComentarioDto,
    @CurrentActor() actor: Actor,
  ) {
    await this.ingresarUC.execute(id, actor, dto.comentario);
  }

  @Post(':id/tomar')
  @HttpCode(204)
  async tomar(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: WorkflowComentarioDto,
    @CurrentActor() actor: Actor,
  ) {
    await this.tomarUC.execute(id, actor, dto.comentario);
  }

  @Post(':id/asignar')
  @HttpCode(204)
  async asignar(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AsignarDto,
    @CurrentActor() actor: Actor,
  ) {
    await this.asignarUC.execute(id, actor, dto.usuarioAsignadoId, dto.comentario);
  }

  @Post(':id/derivar')
  @HttpCode(204)
  async derivar(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: DerivarDto,
    @CurrentActor() actor: Actor,
  ) {
    await this.derivarUC.execute(id, actor, dto.areaDestinoId, dto.comentario);
  }

  @Post(':id/observar')
  @HttpCode(204)
  async observar(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: WorkflowMotivoDto,
    @CurrentActor() actor: Actor,
  ) {
    await this.observarUC.execute(id, actor, dto.comentario);
  }

  @Post(':id/responder-observacion')
  @HttpCode(204)
  async responderObservacion(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: WorkflowMotivoDto,
    @CurrentActor() actor: Actor,
  ) {
    await this.respObsUC.execute(id, actor, dto.comentario);
  }

  @Post(':id/solicitar-intervencion-externa')
  @HttpCode(204)
  async solicitarIntervencion(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: WorkflowComentarioDto,
    @CurrentActor() actor: Actor,
  ) {
    await this.solIntUC.execute(id, actor, dto.comentario);
  }

  @Post(':id/responder-intervencion-externa')
  @HttpCode(204)
  async responderIntervencion(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: WorkflowComentarioDto,
    @CurrentActor() actor: Actor,
  ) {
    await this.respIntUC.execute(id, actor, dto.comentario);
  }

  @Post(':id/aprobar')
  @HttpCode(204)
  async aprobar(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: WorkflowComentarioDto,
    @CurrentActor() actor: Actor,
  ) {
    await this.aprobarUC.execute(id, actor, dto.comentario);
  }

  @Post(':id/rechazar')
  @HttpCode(204)
  async rechazar(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: WorkflowMotivoDto,
    @CurrentActor() actor: Actor,
  ) {
    await this.rechazarUC.execute(id, actor, dto.comentario);
  }

  @Post(':id/cancelar')
  @HttpCode(204)
  async cancelar(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: WorkflowComentarioDto,
    @CurrentActor() actor: Actor,
  ) {
    await this.cancelarUC.execute(id, actor, dto.comentario);
  }

  @Post(':id/cerrar')
  @HttpCode(204)
  async cerrar(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: WorkflowComentarioDto,
    @CurrentActor() actor: Actor,
  ) {
    await this.cerrarUC.execute(id, actor, dto.comentario);
  }
}
