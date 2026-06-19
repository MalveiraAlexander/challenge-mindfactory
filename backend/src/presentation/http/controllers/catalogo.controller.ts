import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AnyAuthGuard } from '../auth/guards';
import { CurrentActor } from '../auth/decorators';
import { Actor } from '../../../domain/value-objects/Actor';
import { ListTiposTramiteUseCase } from '../../../application/use-cases/config/TipoTramiteUseCases';

/**
 * Catálogo de lectura accesible a CUALQUIER identidad autenticada (interna o externa).
 * Lo necesita el portal externo para listar los tipos al crear un trámite. Un externo
 * solo ve los tipos que permiten inicio externo (no se filtra catálogo interno).
 */
@ApiTags('catalogo')
@ApiBearerAuth()
@UseGuards(AnyAuthGuard)
@Controller()
export class CatalogoController {
  constructor(private readonly listTipos: ListTiposTramiteUseCase) {}

  @Get('tipos-tramite')
  @ApiOperation({ summary: 'Lista tipos de trámite (interno o externo).' })
  async tipos(@CurrentActor() actor: Actor, @Query('soloActivos') soloActivos?: string) {
    const tipos = await this.listTipos.execute(soloActivos === 'true');
    return actor.esExterno ? tipos.filter((t) => t.permiteInicioExterno) : tipos;
  }
}
