import { Injectable } from '@nestjs/common';
import { PrismaService } from '../PrismaService';
import { UsuarioExternoRepository, UsuarioExternoModel } from '../../../domain/repositories';
import { EstadoExterno } from '../../../domain/shared/enums';

@Injectable()
export class UsuarioExternoRepositoryPrisma implements UsuarioExternoRepository {
  constructor(private readonly prisma: PrismaService) {}

  private map(
    row: {
      id: string;
      nombre: string;
      email: string;
      documento: string;
      organizacion: string | null;
      estado: string;
      passwordHash: string | null;
      fechaAlta: Date;
    } | null,
  ): UsuarioExternoModel | null {
    return row ? { ...row, estado: row.estado as EstadoExterno } : null;
  }

  async findById(id: string): Promise<UsuarioExternoModel | null> {
    return this.map(await this.prisma.usuarioExterno.findUnique({ where: { id } }));
  }

  async findByEmail(email: string): Promise<UsuarioExternoModel | null> {
    return this.map(await this.prisma.usuarioExterno.findUnique({ where: { email } }));
  }

  async create(input: Omit<UsuarioExternoModel, 'id' | 'fechaAlta'>): Promise<UsuarioExternoModel> {
    const row = await this.prisma.usuarioExterno.create({ data: input });
    return this.map(row)!;
  }

  async update(id: string, input: Partial<UsuarioExternoModel>): Promise<UsuarioExternoModel> {
    const { id: _ignore, fechaAlta: _fa, ...data } = input;
    const row = await this.prisma.usuarioExterno.update({ where: { id }, data });
    return this.map(row)!;
  }

  async search(query: string | undefined, limit: number): Promise<UsuarioExternoModel[]> {
    const q = query?.trim();
    const where = q
      ? {
          OR: [
            { nombre: { contains: q, mode: 'insensitive' as const } },
            { email: { contains: q, mode: 'insensitive' as const } },
            { documento: { contains: q } },
            { organizacion: { contains: q, mode: 'insensitive' as const } },
          ],
        }
      : {};
    const rows = await this.prisma.usuarioExterno.findMany({
      where,
      take: limit,
      orderBy: { nombre: 'asc' },
    });
    return rows.map((r) => this.map(r)!);
  }
}
