import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { InternalAuthGuard } from '../auth/guards';
import { SearchUsuariosExternosUseCase } from '../../../application/use-cases/usuarios/SearchUsuariosExternosUseCase';

/**
 * Directorio de usuarios externos para usuarios internos (búsqueda dinámica al
 * vincular un externo en un trámite Interno→Externo). Solo identidad interna.
 */
@ApiTags('usuarios-externos')
@ApiBearerAuth()
@UseGuards(InternalAuthGuard)
@Controller('usuarios-externos')
export class UsuariosExternosController {
  constructor(private readonly searchUC: SearchUsuariosExternosUseCase) {}

  @Get()
  @ApiOperation({ summary: 'Busca usuarios externos por nombre, email, documento u organización.' })
  @ApiQuery({ name: 'search', required: false })
  @ApiQuery({ name: 'limit', required: false })
  search(@Query('search') search?: string, @Query('limit') limit?: string) {
    return this.searchUC.execute(search, limit ? Number(limit) : 10);
  }
}
