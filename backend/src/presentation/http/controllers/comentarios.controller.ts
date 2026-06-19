import { Body, Controller, Get, Param, ParseUUIDPipe, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AnyAuthGuard } from '../auth/guards';
import { CurrentActor } from '../auth/decorators';
import { Actor } from '../../../domain/value-objects/Actor';
import { CreateComentarioDto } from '../dto/contenido.dto';
import { VisibilidadComentario } from '../../../domain/shared/enums';
import { AddComentarioUseCase } from '../../../application/use-cases/comentarios/AddComentarioUseCase';
import { ListComentariosUseCase } from '../../../application/use-cases/comentarios/ListComentariosUseCase';

@ApiTags('comentarios')
@ApiBearerAuth()
@UseGuards(AnyAuthGuard)
@Controller('tramites/:id/comentarios')
export class ComentariosController {
  constructor(
    private readonly addUC: AddComentarioUseCase,
    private readonly listUC: ListComentariosUseCase,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Lista comentarios respetando visibilidad del actor.' })
  list(@Param('id', ParseUUIDPipe) id: string, @CurrentActor() actor: Actor) {
    return this.listUC.execute(id, actor);
  }

  @Post()
  @ApiOperation({ summary: 'Agrega un comentario.' })
  add(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CreateComentarioDto,
    @CurrentActor() actor: Actor,
  ) {
    return this.addUC.execute(
      id,
      actor,
      dto.mensaje,
      dto.visibilidad ?? VisibilidadComentario.TODOS,
    );
  }
}
