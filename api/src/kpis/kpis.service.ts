import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { startOfMonth, endOfMonth, subMonths } from 'date-fns';

@Injectable()
export class KpisService {
  constructor(private readonly prisma: PrismaService) {}

  async kpisEquipos() {
    const [total, activos, inactivos, enReparacion, valorTotal] = await Promise.all([
      this.prisma.equipo.count({ where: { deletedAt: null } }),
      this.prisma.equipo.count({ where: { deletedAt: null, estado: 'ACTIVO' } }),
      this.prisma.equipo.count({ where: { deletedAt: null, estado: 'INACTIVO' } }),
      this.prisma.equipo.count({ where: { deletedAt: null, estado: 'EN_REPARACION' } }),
      this.prisma.equipo.aggregate({ where: { deletedAt: null }, _sum: { valorAdquisicion: true } }),
    ]);

    const ahora = new Date();
    const en90dias = new Date(ahora.getTime() + 90 * 24 * 3600 * 1000);
    const garantiasPorVencer = await this.prisma.equipo.count({
      where: { deletedAt: null, garantiaFin: { gte: ahora, lte: en90dias } },
    });

    const sinAsignar = await this.prisma.equipo.count({
      where: { deletedAt: null, responsableId: null },
    });

    const porCategoria = await this.prisma.equipo.groupBy({
      by: ['categoriaId'],
      where: { deletedAt: null },
      _count: { id: true },
    });

    const categorias = await this.prisma.categoria.findMany({ where: { deletedAt: null } });
    const catMap = Object.fromEntries(categorias.map(c => [c.id, c.nombre]));

    return {
      total,
      activos,
      inactivos,
      enReparacion,
      disponibilidadOperativa: total > 0 ? ((activos / total) * 100).toFixed(1) : '0',
      valorInventario: Number(valorTotal._sum.valorAdquisicion ?? 0),
      garantiasPorVencer,
      sinAsignar,
      porCategoria: porCategoria.map(p => ({
        categoria: catMap[p.categoriaId] || 'Sin categoría',
        cantidad: p._count.id,
      })),
    };
  }

  async kpisMantenimiento() {
    const hoy = new Date();
    const inicioMes = startOfMonth(hoy);
    const finMes = endOfMonth(hoy);

    const [abiertos, enProceso, resueltosMes, totalMes] = await Promise.all([
      this.prisma.ticket.count({ where: { deletedAt: null, estado: 'ABIERTO' } }),
      this.prisma.ticket.count({ where: { deletedAt: null, estado: 'EN_PROCESO' } }),
      this.prisma.ticket.count({
        where: { deletedAt: null, estado: { in: ['RESUELTO', 'CERRADO'] }, fechaCierre: { gte: inicioMes, lte: finMes } },
      }),
      this.prisma.ticket.count({ where: { deletedAt: null, createdAt: { gte: inicioMes, lte: finMes } } }),
    ]);

    // MTTR (Mean Time To Repair) en horas
    const ticketsResueltos = await this.prisma.ticket.findMany({
      where: { deletedAt: null, fechaResolucion: { not: null }, fechaAsignacion: { not: null } },
      select: { fechaAsignacion: true, fechaResolucion: true },
      take: 100,
    });
    let mttr = 0;
    if (ticketsResueltos.length > 0) {
      const totalHoras = ticketsResueltos.reduce((acc, t) => {
        if (t.fechaAsignacion && t.fechaResolucion) {
          return acc + (t.fechaResolucion.getTime() - t.fechaAsignacion.getTime()) / 3600000;
        }
        return acc;
      }, 0);
      mttr = Math.round(totalHoras / ticketsResueltos.length);
    }

    // Cumplimiento SLA
    const ticketsFueraSlaMes = await this.prisma.ticket.count({
      where: {
        deletedAt: null,
        createdAt: { gte: inicioMes, lte: finMes },
        fechaLimite: { lt: hoy },
        estado: { notIn: ['CERRADO', 'RESUELTO'] },
      },
    });
    const cumplimientoSLA = totalMes > 0 ? (((totalMes - ticketsFueraSlaMes) / totalMes) * 100).toFixed(1) : '100';

    // Costo del periodo
    const costoMes = await this.prisma.ticket.aggregate({
      where: { deletedAt: null, createdAt: { gte: inicioMes, lte: finMes } },
      _sum: { costo: true },
    });

    // Preventivos próximos 7 días
    const en7dias = new Date(hoy.getTime() + 7 * 24 * 3600 * 1000);
    const preventivosPendientes = await this.prisma.mantenimientoProgramado.count({
      where: { activo: true, proximaFecha: { gte: hoy, lte: en7dias } },
    });

    // Tendencia 6 meses
    const tendencia = await Promise.all(
      Array.from({ length: 6 }, (_, i) => {
        const mes = subMonths(hoy, 5 - i);
        const inicio = startOfMonth(mes);
        const fin = endOfMonth(mes);
        return Promise.all([
          this.prisma.ticket.count({ where: { deletedAt: null, createdAt: { gte: inicio, lte: fin } } }),
          this.prisma.ticket.count({ where: { deletedAt: null, estado: { in: ['CERRADO', 'RESUELTO'] }, fechaCierre: { gte: inicio, lte: fin } } }),
        ]).then(([abiertos, cerrados]) => ({
          mes: inicio.toISOString().slice(0, 7),
          abiertos,
          cerrados,
        }));
      }),
    );

    // Por prioridad
    const porPrioridad = await this.prisma.ticket.groupBy({
      by: ['prioridad'],
      where: { deletedAt: null },
      _count: { id: true },
    });

    return {
      abiertos,
      enProceso,
      resueltosMes,
      mttr,
      cumplimientoSLA,
      ticketsFueraSlaMes,
      costoMes: Number(costoMes._sum.costo ?? 0),
      preventivosPendientes,
      tendencia,
      porPrioridad: porPrioridad.map(p => ({ prioridad: p.prioridad, cantidad: p._count.id })),
    };
  }
}
