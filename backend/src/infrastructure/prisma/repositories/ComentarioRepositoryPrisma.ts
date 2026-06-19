import { Injectable } from '@nestjs/common';
import { PrismaService } from '../PrismaService';
import { ComentarioRepository, ComentarioModel } from '../../../domain/repositories';
import { TipoUsuario, VisibilidadComentario } from '../../../domain/shared/enums';

@Injectable()
export class ComentarioRepositoryPrisma implements ComentarioRepository {
  constructor(private readonly prisma: PrismaService) {}

  private map(row: {
    id: string;
    tramiteId: string;
    mensaje: string;
    visibilidad: string;
    autorTipo: string;
    autorId: string;
    fecha: Date;
  }): ComentarioModel {
    return {
      ...row,
      visibilidad: row.visibilidad as VisibilidadComentario,
      autorTipo: row.autorTipo as TipoUsuario,
    };
  }

  async create(
    input: Omit<ComentarioModel, 'id' | 'fecha'> & { fecha: Date },
  ): Promise<ComentarioModel> {
    const row = await this.prisma.comentarioTramite.create({
      data: {
        tramiteId: input.tramiteId,
        mensaje: input.mensaje,
        visibilidad: input.visibilidad,
        autorTipo: input.autorTipo,
        autorId: input.autorId,
        fecha: input.fecha,
      },
    });
    return this.map(row);
  }

  async listByTramite(
    tramiteId: string,
    visibilidades: VisibilidadComentario[],
  ): Promise<ComentarioModel[]> {
    const rows = await this.prisma.comentarioTramite.findMany({
      where: { tramiteId, visibilidad: { in: visibilidades } },
      orderBy: { fecha: 'asc' },
    });
    return rows.map((r) => this.map(r));
  }
}
