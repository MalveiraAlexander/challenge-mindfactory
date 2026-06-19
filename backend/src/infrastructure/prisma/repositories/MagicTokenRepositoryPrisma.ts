import { Injectable } from '@nestjs/common';
import { PrismaService } from '../PrismaService';
import { MagicTokenRepository } from '../../../domain/repositories';

@Injectable()
export class MagicTokenRepositoryPrisma implements MagicTokenRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(input: {
    usuarioId: string;
    tokenHash: string;
    purpose: string;
    expiresAt: Date;
  }): Promise<void> {
    await this.prisma.magicToken.create({
      data: {
        usuarioId: input.usuarioId,
        tokenHash: input.tokenHash,
        purpose: input.purpose,
        expiresAt: input.expiresAt,
      },
    });
  }

  async findValidByHash(
    tokenHash: string,
  ): Promise<{ id: string; usuarioId: string; purpose: string } | null> {
    const row = await this.prisma.magicToken.findUnique({ where: { tokenHash } });
    if (!row || row.consumedAt || row.expiresAt.getTime() < Date.now()) return null;
    return { id: row.id, usuarioId: row.usuarioId, purpose: row.purpose };
  }

  async consume(id: string, now: Date): Promise<void> {
    await this.prisma.magicToken.update({ where: { id }, data: { consumedAt: now } });
  }
}
