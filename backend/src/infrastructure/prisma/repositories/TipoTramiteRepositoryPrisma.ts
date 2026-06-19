import { Injectable } from '@nestjs/common';
import { PrismaService } from '../PrismaService';
import { TipoTramiteRepository, TipoTramiteModel } from '../../../domain/repositories';

@Injectable()
export class TipoTramiteRepositoryPrisma implements TipoTramiteRepository {
  constructor(private readonly prisma: PrismaService) {}

  list(soloActivos?: boolean): Promise<TipoTramiteModel[]> {
    return this.prisma.tipoTramite.findMany({
      where: soloActivos ? { activo: true } : undefined,
      orderBy: { nombre: 'asc' },
    });
  }

  findById(id: string): Promise<TipoTramiteModel | null> {
    return this.prisma.tipoTramite.findUnique({ where: { id } });
  }

  create(input: Omit<TipoTramiteModel, 'id'>): Promise<TipoTramiteModel> {
    return this.prisma.tipoTramite.create({ data: input });
  }

  update(id: string, input: Partial<Omit<TipoTramiteModel, 'id'>>): Promise<TipoTramiteModel> {
    return this.prisma.tipoTramite.update({ where: { id }, data: input });
  }
}
