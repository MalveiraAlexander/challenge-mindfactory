import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Res,
  UseGuards,
} from '@nestjs/common';
import { FastifyReply } from 'fastify';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AnyAuthGuard } from '../auth/guards';
import { CurrentActor } from '../auth/decorators';
import { Actor } from '../../../domain/value-objects/Actor';
import { CreateDocumentoDto } from '../dto/contenido.dto';
import { AddDocumentoUseCase } from '../../../application/use-cases/documentos/AddDocumentoUseCase';
import { ListDocumentosUseCase } from '../../../application/use-cases/documentos/ListDocumentosUseCase';
import { DownloadDocumentoUseCase } from '../../../application/use-cases/documentos/DownloadDocumentoUseCase';
import { DeleteDocumentoUseCase } from '../../../application/use-cases/documentos/DeleteDocumentoUseCase';

@ApiTags('documentos')
@ApiBearerAuth()
@UseGuards(AnyAuthGuard)
@Controller('tramites/:id/documentos')
export class DocumentosController {
  constructor(
    private readonly addUC: AddDocumentoUseCase,
    private readonly listUC: ListDocumentosUseCase,
    private readonly downloadUC: DownloadDocumentoUseCase,
    private readonly deleteUC: DeleteDocumentoUseCase,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Lista documentos visibles para el actor.' })
  list(@Param('id', ParseUUIDPipe) id: string, @CurrentActor() actor: Actor) {
    return this.listUC.execute(id, actor);
  }

  @Post()
  @ApiOperation({ summary: 'Adjunta un documento (base64).' })
  add(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CreateDocumentoDto,
    @CurrentActor() actor: Actor,
  ) {
    return this.addUC.execute(id, actor, {
      nombreArchivo: dto.nombreArchivo,
      mimeType: dto.mimeType,
      content: Buffer.from(dto.contentBase64, 'base64'),
      visibilidad: dto.visibilidad,
    });
  }

  @Get(':documentoId')
  @ApiOperation({ summary: 'Descarga un documento.' })
  async download(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('documentoId', ParseUUIDPipe) documentoId: string,
    @CurrentActor() actor: Actor,
    @Res() reply: FastifyReply,
  ) {
    const { doc, content } = await this.downloadUC.execute(id, documentoId, actor);
    reply
      .header('Content-Type', doc.mimeType)
      .header('Content-Disposition', `attachment; filename="${doc.nombreArchivo}"`)
      .send(content);
  }

  @Delete(':documentoId')
  @HttpCode(204)
  @ApiOperation({ summary: 'Elimina un documento (autor o ADMIN).' })
  async remove(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('documentoId', ParseUUIDPipe) documentoId: string,
    @CurrentActor() actor: Actor,
  ) {
    await this.deleteUC.execute(id, documentoId, actor);
  }
}
