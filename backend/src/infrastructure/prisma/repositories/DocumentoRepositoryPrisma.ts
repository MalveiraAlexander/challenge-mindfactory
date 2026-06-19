import { Injectable } from '@nestjs/common';
import { PrismaService } from '../PrismaService';
import { DocumentoRepository, DocumentoModel } from '../../../domain/repositories';
import { TipoUsuario, VisibilidadComentario } from '../../../domain/shared/enums';

@Injectable()
export class DocumentoRepositoryPrisma implements DocumentoRepository {
  constructor(private readonly prisma: PrismaService) {}

  private map(row: {
    id: string;
    tramiteId: string;
    nombreArchivo: string;
    mimeType: string;
    size: number;
    storageKey: string;
    visibilidad: string;
    subidoPorTipo: string;
    subidoPorId: string;
    fechaCarga: Date;
  }): DocumentoModel {
    return {
      ...row,
      visibilidad: row.visibilidad as VisibilidadComentario,
      subidoPorTipo: row.subidoPorTipo as TipoUsuario,
    };
  }

  async create(
    input: Omit<DocumentoModel, 'id' | 'fechaCarga'> & { fechaCarga: Date },
  ): Promise<DocumentoModel> {
    const row = await this.prisma.documentoTramite.create({
      data: {
        tramiteId: input.tramiteId,
        nombreArchivo: input.nombreArchivo,
        mimeType: input.mimeType,
        size: input.size,
        storageKey: input.storageKey,
        visibilidad: input.visibilidad,
        subidoPorTipo: input.subidoPorTipo,
        subidoPorId: input.subidoPorId,
        fechaCarga: input.fechaCarga,
      },
    });
    return this.map(row);
  }

  async listByTramite(
    tramiteId: string,
    visibilidades: VisibilidadComentario[],
  ): Promise<DocumentoModel[]> {
    const rows = await this.prisma.documentoTramite.findMany({
      where: { tramiteId, visibilidad: { in: visibilidades } },
      orderBy: { fechaCarga: 'asc' },
    });
    return rows.map((r) => this.map(r));
  }

  async findById(id: string): Promise<DocumentoModel | null> {
    const row = await this.prisma.documentoTramite.findUnique({ where: { id } });
    return row ? this.map(row) : null;
  }

  async delete(id: string): Promise<void> {
    await this.prisma.documentoTramite.delete({ where: { id } });
  }
}
