import { Injectable } from '@nestjs/common';
import { PrismaService } from '../PrismaService';
import { AreaRepository, AreaModel } from '../../../domain/repositories';

@Injectable()
export class AreaRepositoryPrisma implements AreaRepository {
  constructor(private readonly prisma: PrismaService) {}

  list(soloActivas?: boolean): Promise<AreaModel[]> {
    return this.prisma.area.findMany({
      where: soloActivas ? { activa: true } : undefined,
      orderBy: { nombre: 'asc' },
    });
  }

  findById(id: string): Promise<AreaModel | null> {
    return this.prisma.area.findUnique({ where: { id } });
  }

  create(input: Omit<AreaModel, 'id'>): Promise<AreaModel> {
    return this.prisma.area.create({ data: input });
  }

  update(id: string, input: Partial<Omit<AreaModel, 'id'>>): Promise<AreaModel> {
    return this.prisma.area.update({ where: { id }, data: input });
  }
}
