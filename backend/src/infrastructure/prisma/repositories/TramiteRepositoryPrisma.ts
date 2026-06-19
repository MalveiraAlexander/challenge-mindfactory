import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../PrismaService';
import {
  TramiteRepository,
  TramiteFiltros,
  TramiteView,
  PaginatedResult,
} from '../../../domain/repositories/TramiteRepository';
import { Tramite } from '../../../domain/entities/Tramite';
import { MovimientoDescriptor } from '../../../domain/entities/MovimientoDescriptor';
import { EstadoTramite } from '../../../domain/shared/enums';
import { slaVencido } from '../../../domain/services/sla';
import { toTramiteDomain } from '../mappers';

@Injectable()
export class TramiteRepositoryPrisma implements TramiteRepository {
  constructor(private readonly prisma: PrismaService) {}

  async nextNumero(now: Date): Promise<string> {
    const year = now.getFullYear();
    const count = await this.prisma.tramite.count({
      where: { numero: { startsWith: `TR-${year}-` } },
    });
    return `TR-${year}-${String(count + 1).padStart(5, '0')}`;
  }

  async findById(id: string): Promise<Tramite | null> {
    const row = await this.prisma.tramite.findUnique({ where: { id } });
    return row ? toTramiteDomain(row) : null;
  }

  async findViewById(id: string): Promise<TramiteView | null> {
    const row = await this.prisma.tramite.findUnique({
      where: { id },
      include: { tipoTramite: true, areaActual: true, usuarioAsignado: true, usuarioExterno: true },
    });
    return row ? this.toView(row) : null;
  }

  async list(filtros: TramiteFiltros): Promise<PaginatedResult<TramiteView>> {
    const page = Math.max(1, filtros.page ?? 1);
    const pageSize = Math.min(100, Math.max(1, filtros.pageSize ?? 20));

    const where: Prisma.TramiteWhereInput = {
      estado: filtros.estado,
      origen: filtros.origen,
      prioridad: filtros.prioridad,
      areaActualId: filtros.areaActualId,
      usuarioExternoId: filtros.usuarioExternoId,
      tipoTramiteId: filtros.tipoTramiteId,
      fechaCreacion:
        filtros.desde || filtros.hasta ? { gte: filtros.desde, lte: filtros.hasta } : undefined,
      OR: filtros.texto
        ? [
            { titulo: { contains: filtros.texto, mode: 'insensitive' } },
            { numero: { contains: filtros.texto, mode: 'insensitive' } },
            { descripcion: { contains: filtros.texto, mode: 'insensitive' } },
          ]
        : undefined,
    };

    const [rows, total] = await this.prisma.$transaction([
      this.prisma.tramite.findMany({
        where,
        include: {
          tipoTramite: true,
          areaActual: true,
          usuarioAsignado: true,
          usuarioExterno: true,
        },
        orderBy: { fechaCreacion: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.tramite.count({ where }),
    ]);

    return { items: rows.map((r) => this.toView(r)), total, page, pageSize };
  }

  async createWithMovimiento(tramite: Tramite, movimiento: MovimientoDescriptor): Promise<void> {
    const s = tramite.toSnapshot();
    await this.prisma.$transaction(async (tx) => {
      await tx.tramite.create({
        data: {
          id: s.id,
          numero: s.numero,
          tipoTramiteId: s.tipoTramiteId,
          titulo: s.titulo,
          descripcion: s.descripcion,
          origen: s.origen,
          estado: s.estado,
          prioridad: s.prioridad,
          areaActualId: s.areaActualId,
          usuarioAsignadoId: s.usuarioAsignadoId,
          usuarioExternoId: s.usuarioExternoId,
          creadoPorTipo: s.creadoPorTipo,
          creadoPorId: s.creadoPorId,
          fechaCreacion: s.fechaCreacion,
          version: s.version,
        },
      });
      await tx.movimientoTramite.create({ data: this.movData(s.id, movimiento) });
    });
  }

  /**
   * Transición atómica con bloqueo optimista. El UPDATE condiciona por `version`;
   * si otra transacción ya avanzó la versión, updateMany afecta 0 filas y devolvemos
   * false (el caso de uso lo traduce a 409). Esto evita doble-toma concurrente.
   */
  async saveTransition(
    tramite: Tramite,
    expectedVersion: number,
    movimiento: MovimientoDescriptor,
  ): Promise<boolean> {
    const s = tramite.toSnapshot();
    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.tramite.updateMany({
        where: { id: s.id, version: expectedVersion },
        data: {
          estado: s.estado,
          areaActualId: s.areaActualId,
          usuarioAsignadoId: s.usuarioAsignadoId,
          titulo: s.titulo,
          descripcion: s.descripcion,
          prioridad: s.prioridad,
          fechaCierre: s.fechaCierre,
          version: { increment: 1 },
        },
      });
      if (updated.count === 0) return false;
      await tx.movimientoTramite.create({ data: this.movData(s.id, movimiento) });
      return true;
    });
  }

  async delete(id: string): Promise<void> {
    await this.prisma.tramite.delete({ where: { id } });
  }

  // ─────────────────────────────── helpers ──────────────────────────────────

  private movData(tramiteId: string, m: MovimientoDescriptor) {
    return {
      tramiteId,
      estadoAnterior: m.estadoAnterior ?? null,
      estadoNuevo: m.estadoNuevo,
      areaAnteriorId: m.areaAnteriorId,
      areaNuevaId: m.areaNuevaId,
      usuarioTipo: m.usuarioTipo,
      usuarioId: m.usuarioId,
      accion: m.accion,
      comentario: m.comentario ?? null,
    };
  }

  private toView(
    row: Prisma.TramiteGetPayload<{
      include: { tipoTramite: true; areaActual: true; usuarioAsignado: true; usuarioExterno: true };
    }>,
  ): TramiteView {
    const vencido = slaVencido(
      row.estado as EstadoTramite,
      row.fechaCreacion,
      row.tipoTramite.slaHoras,
    );

    return {
      tramite: toTramiteDomain(row),
      numero: row.numero,
      titulo: row.titulo,
      descripcion: row.descripcion,
      prioridad: row.prioridad as TramiteView['prioridad'],
      tipoTramiteNombre: row.tipoTramite.nombre,
      areaActualNombre: row.areaActual?.nombre ?? null,
      usuarioAsignadoNombre: row.usuarioAsignado?.nombre ?? null,
      usuarioExternoNombre: row.usuarioExterno?.nombre ?? null,
      slaHoras: row.tipoTramite.slaHoras,
      fechaCreacion: row.fechaCreacion,
      fechaActualizacion: row.fechaActualizacion,
      fechaCierre: row.fechaCierre,
      slaVencido: vencido,
    };
  }
}
