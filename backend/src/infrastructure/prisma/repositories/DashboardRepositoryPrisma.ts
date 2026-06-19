import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../PrismaService';
import { DashboardRepository, DashboardData } from '../../../domain/repositories';
import { EstadoTramite } from '../../../domain/shared/enums';
import { slaVencido } from '../../../domain/services/sla';
import { mapMovimiento } from './MovimientoRepositoryPrisma';

@Injectable()
export class DashboardRepositoryPrisma implements DashboardRepository {
  constructor(private readonly prisma: PrismaService) {}

  async build(scope: { areaId?: string }): Promise<DashboardData> {
    const where: Prisma.TramiteWhereInput = scope.areaId ? { areaActualId: scope.areaId } : {};

    const tramites = await this.prisma.tramite.findMany({
      where,
      select: {
        estado: true,
        origen: true,
        areaActualId: true,
        fechaCreacion: true,
        fechaCierre: true,
        areaActual: { select: { nombre: true } },
        tipoTramite: { select: { slaHoras: true } },
      },
    });

    const porEstado: Record<string, number> = {};
    const porOrigen: Record<string, number> = {};
    const porAreaMap = new Map<string, { areaNombre: string; cantidad: number }>();
    let vencidosPorSla = 0;
    let sumaResolucionMs = 0;
    let cerrados = 0;
    const ahora = Date.now();

    for (const t of tramites) {
      porEstado[t.estado] = (porEstado[t.estado] ?? 0) + 1;
      porOrigen[t.origen] = (porOrigen[t.origen] ?? 0) + 1;

      if (t.areaActualId) {
        const cur = porAreaMap.get(t.areaActualId) ?? {
          areaNombre: t.areaActual?.nombre ?? '—',
          cantidad: 0,
        };
        cur.cantidad += 1;
        porAreaMap.set(t.areaActualId, cur);
      }

      if (
        slaVencido(
          t.estado as EstadoTramite,
          t.fechaCreacion,
          t.tipoTramite.slaHoras,
          new Date(ahora),
        )
      ) {
        vencidosPorSla += 1;
      }

      if (t.fechaCierre) {
        sumaResolucionMs += t.fechaCierre.getTime() - t.fechaCreacion.getTime();
        cerrados += 1;
      }
    }

    const ultimos = await this.prisma.movimientoTramite.findMany({
      where: scope.areaId ? { tramite: { areaActualId: scope.areaId } } : {},
      include: { areaAnterior: true, areaNueva: true },
      orderBy: { fecha: 'desc' },
      take: 10,
    });

    return {
      porEstado,
      porOrigen,
      vencidosPorSla,
      promedioResolucionHoras: cerrados ? sumaResolucionMs / cerrados / 3600000 : null,
      porArea: [...porAreaMap.entries()].map(([areaId, v]) => ({
        areaId,
        areaNombre: v.areaNombre,
        cantidad: v.cantidad,
      })),
      ultimosMovimientos: ultimos.map(mapMovimiento),
    };
  }
}
