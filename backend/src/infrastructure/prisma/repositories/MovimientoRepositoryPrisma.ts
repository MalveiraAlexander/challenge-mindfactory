import { Injectable } from '@nestjs/common';
import { PrismaService } from '../PrismaService';
import { MovimientoRepository, MovimientoModel } from '../../../domain/repositories';
import { AccionMovimiento, EstadoTramite, TipoUsuario } from '../../../domain/shared/enums';

type Row = {
  id: string;
  tramiteId: string;
  estadoAnterior: string | null;
  estadoNuevo: string;
  areaAnteriorId: string | null;
  areaNuevaId: string | null;
  usuarioTipo: string;
  usuarioId: string;
  accion: string;
  comentario: string | null;
  fecha: Date;
  areaAnterior?: { nombre: string } | null;
  areaNueva?: { nombre: string } | null;
};

export function mapMovimiento(row: Row): MovimientoModel {
  return {
    id: row.id,
    tramiteId: row.tramiteId,
    estadoAnterior: (row.estadoAnterior as EstadoTramite) ?? null,
    estadoNuevo: row.estadoNuevo as EstadoTramite,
    areaAnteriorId: row.areaAnteriorId,
    areaNuevaId: row.areaNuevaId,
    areaAnteriorNombre: row.areaAnterior?.nombre ?? null,
    areaNuevaNombre: row.areaNueva?.nombre ?? null,
    usuarioTipo: row.usuarioTipo as TipoUsuario,
    usuarioId: row.usuarioId,
    accion: row.accion as AccionMovimiento,
    comentario: row.comentario,
    fecha: row.fecha,
  };
}

@Injectable()
export class MovimientoRepositoryPrisma implements MovimientoRepository {
  constructor(private readonly prisma: PrismaService) {}

  async listByTramite(tramiteId: string): Promise<MovimientoModel[]> {
    const rows = await this.prisma.movimientoTramite.findMany({
      where: { tramiteId },
      include: { areaAnterior: true, areaNueva: true },
      orderBy: { fecha: 'asc' },
    });
    return rows.map(mapMovimiento);
  }
}
