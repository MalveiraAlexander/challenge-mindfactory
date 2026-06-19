import { Injectable } from '@nestjs/common';
import { PrismaService } from '../PrismaService';
import { UsuarioInternoRepository, UsuarioInternoModel } from '../../../domain/repositories';
import { RolInterno } from '../../../domain/shared/enums';

@Injectable()
export class UsuarioInternoRepositoryPrisma implements UsuarioInternoRepository {
  constructor(private readonly prisma: PrismaService) {}

  private map(
    row: {
      id: string;
      nombre: string;
      email: string;
      areaId: string;
      rol: string;
      azureObjectId: string | null;
      activo: boolean;
    } | null,
  ): UsuarioInternoModel | null {
    return row ? { ...row, rol: row.rol as RolInterno } : null;
  }

  async findById(id: string): Promise<UsuarioInternoModel | null> {
    return this.map(await this.prisma.usuarioInterno.findUnique({ where: { id } }));
  }

  async findByEmail(email: string): Promise<UsuarioInternoModel | null> {
    return this.map(await this.prisma.usuarioInterno.findUnique({ where: { email } }));
  }

  async findByAzureObjectId(oid: string): Promise<UsuarioInternoModel | null> {
    return this.map(await this.prisma.usuarioInterno.findUnique({ where: { azureObjectId: oid } }));
  }
}
