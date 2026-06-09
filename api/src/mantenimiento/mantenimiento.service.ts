import { Injectable, NotFoundException } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaService } from '../prisma/prisma.service';
import { NotificacionesService } from '../notificaciones/notificaciones.service';
import { FrecuenciaMantenimiento } from '@prisma/client';
import { addDays, addWeeks, addMonths, addYears } from 'date-fns';
import { CreateMantenimientoDto } from './dto/create-mantenimiento.dto';
import { UpdateMantenimientoDto } from './dto/update-mantenimiento.dto';

@Injectable()
export class MantenimientoService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notificaciones: NotificacionesService,
  ) {}

  findAll() {
    return this.prisma.mantenimientoProgramado.findMany({
      include: {
        equipo: { select: { id: true, nombre: true, codigoInventario: true } },
        categoria: { select: { id: true, nombre: true } },
      },
      orderBy: { proximaFecha: 'asc' },
    });
  }

  async findOne(id: string) {
    const m = await this.prisma.mantenimientoProgramado.findUnique({ where: { id } });
    if (!m) throw new NotFoundException('Mantenimiento no encontrado');
    return m;
  }

  create(dto: CreateMantenimientoDto) {
    return this.prisma.mantenimientoProgramado.create({
      data: {
        nombre: dto.nombre,
        descripcion: dto.descripcion,
        frecuencia: dto.frecuencia,
        intervaloDias: dto.intervaloDias,
        proximaFecha: new Date(dto.proximaFecha),
        equipoId: dto.equipoId,
        categoriaId: dto.categoriaId,
        generaTicketAutomatico: dto.generaTicketAutomatico ?? true,
        activo: dto.activo ?? true,
      },
    });
  }

  async update(id: string, dto: UpdateMantenimientoDto) {
    await this.findOne(id);
    return this.prisma.mantenimientoProgramado.update({
      where: { id },
      data: {
        ...dto,
        proximaFecha: dto.proximaFecha ? new Date(dto.proximaFecha) : undefined,
      },
    });
  }

  async remove(id: string) {
    await this.findOne(id);
    return this.prisma.mantenimientoProgramado.delete({ where: { id } });
  }

  @Cron(CronExpression.EVERY_DAY_AT_8AM)
  async verificarMantenimientos() {
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);
    const manana = new Date(hoy);
    manana.setDate(manana.getDate() + 1);

    const pendientes = await this.prisma.mantenimientoProgramado.findMany({
      where: { activo: true, proximaFecha: { gte: hoy, lt: manana } },
      include: { equipo: true },
    });

    for (const m of pendientes) {
      if (m.generaTicketAutomatico && m.equipoId) {
        const sla = await this.prisma.sLA.findFirst({ where: { prioridad: 'MEDIA' } });
        const adminUser = await this.prisma.usuario.findFirst({
          where: { rol: { nombre: 'Administrador' }, activo: true },
        });
        if (!adminUser) continue;

        const codigo = `TK-MANT-${Date.now().toString().slice(-6)}`;
        await this.prisma.ticket.create({
          data: {
            codigo,
            equipoId: m.equipoId,
            tipo: 'MANT_PREVENTIVO',
            titulo: m.nombre,
            descripcion: m.descripcion || `Mantenimiento preventivo programado: ${m.nombre}`,
            prioridad: 'MEDIA',
            solicitanteId: adminUser.id,
            slaId: sla?.id,
          },
        });
      }

      // Actualizar proxima fecha
      const siguiente = this.calcularSiguienteEjecucion(m.proximaFecha, m.frecuencia, m.intervaloDias);
      await this.prisma.mantenimientoProgramado.update({
        where: { id: m.id },
        data: { ultimaEjecucion: hoy, proximaFecha: siguiente },
      });

      // Notificar a técnicos
      const tecnicos = await this.prisma.usuario.findMany({
        where: { rol: { nombre: 'Técnico' }, activo: true },
      });
      for (const tec of tecnicos) {
        await this.notificaciones.crear(
          tec.id, 'MANTENIMIENTO', `Mantenimiento programado hoy: ${m.nombre}`,
          m.equipo ? `Equipo: ${m.equipo.nombre}` : 'Verificar equipos',
          'MANTENIMIENTO', m.id,
        );
      }
    }
  }

  private calcularSiguienteEjecucion(base: Date, frecuencia: FrecuenciaMantenimiento, intervaloDias?: number | null): Date {
    switch (frecuencia) {
      case 'SEMANAL': return addWeeks(base, 1);
      case 'MENSUAL': return addMonths(base, 1);
      case 'TRIMESTRAL': return addMonths(base, 3);
      case 'SEMESTRAL': return addMonths(base, 6);
      case 'ANUAL': return addYears(base, 1);
      case 'PERSONALIZADA': return addDays(base, intervaloDias ?? 30);
      default: return addMonths(base, 1);
    }
  }
}
