import { Injectable, NotFoundException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { EstadoTicket, EstadoEquipo, TipoEvento } from '@prisma/client';
import { CreateTicketDto } from './dto/create-ticket.dto';
import { QueryTicketsDto } from './dto/query-tickets.dto';
import { NotificacionesService } from '../notificaciones/notificaciones.service';
import { AuditoriaService } from '../auditoria/auditoria.service';
import { paginationParams, paginate } from '../common/utils/pagination.util';
import { addHours } from 'date-fns';

const INCLUDE_TICKET = {
  equipo: { select: { id: true, nombre: true, codigoInventario: true } },
  solicitante: { select: { id: true, nombres: true, apellidos: true, email: true } },
  tecnico: { select: { id: true, nombres: true, apellidos: true, email: true } },
  sla: true,
};

const TRANSICIONES_VALIDAS: Record<EstadoTicket, EstadoTicket[]> = {
  ABIERTO: [EstadoTicket.ASIGNADO, EstadoTicket.RECHAZADO],
  ASIGNADO: [EstadoTicket.EN_PROCESO, EstadoTicket.RECHAZADO],
  EN_PROCESO: [EstadoTicket.EN_ESPERA, EstadoTicket.RESUELTO],
  EN_ESPERA: [EstadoTicket.EN_PROCESO],
  RESUELTO: [EstadoTicket.CERRADO, EstadoTicket.ABIERTO],
  CERRADO: [],
  RECHAZADO: [],
};

@Injectable()
export class TicketsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notificaciones: NotificacionesService,
    private readonly auditoria: AuditoriaService,
  ) {}

  async findAll(query: QueryTicketsDto) {
    const { page = 1, pageSize = 20, q, estado, prioridad, tipo, equipoId, tecnicoId, solicitanteId } = query;
    const { skip, take } = paginationParams(page, pageSize);

    const where: Record<string, unknown> = { deletedAt: null };
    if (q) where['OR'] = [
      { titulo: { contains: q, mode: 'insensitive' } },
      { codigo: { contains: q, mode: 'insensitive' } },
    ];
    if (estado) where['estado'] = estado;
    if (prioridad) where['prioridad'] = prioridad;
    if (tipo) where['tipo'] = tipo;
    if (equipoId) where['equipoId'] = equipoId;
    if (tecnicoId) where['tecnicoId'] = tecnicoId;
    if (solicitanteId) where['solicitanteId'] = solicitanteId;

    const [data, total] = await Promise.all([
      this.prisma.ticket.findMany({ where, include: INCLUDE_TICKET, skip, take, orderBy: { createdAt: 'desc' } }),
      this.prisma.ticket.count({ where }),
    ]);
    return paginate(data, total, page, pageSize);
  }

  async findOne(id: string) {
    const ticket = await this.prisma.ticket.findFirst({
      where: { id, deletedAt: null },
      include: {
        ...INCLUDE_TICKET,
        comentarios: {
          include: { usuario: { select: { id: true, nombres: true, apellidos: true } } },
          orderBy: { createdAt: 'asc' },
        },
        adjuntos: true,
      },
    });
    if (!ticket) throw new NotFoundException('Ticket no encontrado');
    return ticket;
  }

  async create(dto: CreateTicketDto, userId: string) {
    const equipo = await this.prisma.equipo.findFirst({ where: { id: dto.equipoId, deletedAt: null } });
    if (!equipo) throw new NotFoundException('Equipo no encontrado');

    const sla = await this.prisma.sLA.findFirst({ where: { prioridad: dto.prioridad } });
    const fechaLimite = sla ? addHours(new Date(), sla.tiempoResolucionHoras) : undefined;

    const codigo = `TK-${Date.now().toString().slice(-6)}`;

    const ticket = await this.prisma.ticket.create({
      data: {
        codigo,
        equipoId: dto.equipoId,
        tipo: dto.tipo,
        titulo: dto.titulo,
        descripcion: dto.descripcion,
        prioridad: dto.prioridad,
        solicitanteId: userId,
        slaId: sla?.id,
        fechaLimite,
      },
      include: INCLUDE_TICKET,
    });

    await this.auditoria.log(userId, 'CREAR_TICKET', 'Ticket', ticket.id, null, ticket);
    return ticket;
  }

  async asignar(id: string, tecnicoId: string, userId: string) {
    const ticket = await this.findOne(id);
    if (ticket.estado !== EstadoTicket.ABIERTO && ticket.estado !== EstadoTicket.ASIGNADO) {
      throw new BadRequestException('Solo se puede asignar tickets en estado ABIERTO o ASIGNADO');
    }
    const updated = await this.prisma.ticket.update({
      where: { id },
      data: { tecnicoId, estado: EstadoTicket.ASIGNADO, fechaAsignacion: new Date() },
      include: INCLUDE_TICKET,
    });
    await this.notificaciones.crear(tecnicoId, 'TICKET_ASIGNADO', `Ticket ${ticket.codigo} asignado`, `Se te asignó: ${ticket.titulo}`, 'TICKET', id);
    await this.auditoria.log(userId, 'ASIGNAR_TICKET', 'Ticket', id, { tecnicoId: ticket.tecnicoId }, { tecnicoId });
    return updated;
  }

  async cambiarEstado(id: string, nuevoEstado: EstadoTicket, userId: string, userPermisos: string[], comentario?: string, costo?: number, solucion?: string) {
    const ticket = await this.findOne(id);

    // Técnicos solo pueden cambiar sus tickets
    if (!userPermisos.includes('tickets.gestionar') && ticket.tecnicoId !== userId) {
      throw new ForbiddenException('Solo puedes gestionar tickets asignados a ti');
    }

    const permitidos = TRANSICIONES_VALIDAS[ticket.estado];
    if (!permitidos.includes(nuevoEstado)) {
      throw new BadRequestException(`Transición inválida: ${ticket.estado} → ${nuevoEstado}`);
    }

    const ahora = new Date();
    const updateData: Record<string, unknown> = { estado: nuevoEstado };
    if (nuevoEstado === EstadoTicket.EN_PROCESO) {
      await this.prisma.equipo.update({ where: { id: ticket.equipoId }, data: { estado: EstadoEquipo.EN_REPARACION } });
      await this.prisma.historialEquipo.create({
        data: { equipoId: ticket.equipoId, tipoEvento: TipoEvento.CAMBIO_ESTADO, estadoAnterior: ticket.equipo.nombre, estadoNuevo: 'EN_REPARACION', usuarioId: userId, comentario: `Ticket ${ticket.codigo}` },
      });
    }
    if (nuevoEstado === EstadoTicket.RESUELTO) {
      updateData['fechaResolucion'] = ahora;
      if (solucion) updateData['solucion'] = solucion;
      if (costo) updateData['costo'] = costo;
    }
    if (nuevoEstado === EstadoTicket.CERRADO) {
      updateData['fechaCierre'] = ahora;
      await this.prisma.equipo.update({ where: { id: ticket.equipoId }, data: { estado: EstadoEquipo.ACTIVO } });
    }

    const updated = await this.prisma.ticket.update({ where: { id }, data: updateData, include: INCLUDE_TICKET });

    if (comentario) {
      await this.prisma.ticketComentario.create({
        data: { ticketId: id, usuarioId: userId, mensaje: comentario, esInterno: true },
      });
    }

    await this.notificaciones.crear(
      ticket.solicitanteId,
      'TICKET_ESTADO',
      `Ticket ${ticket.codigo} actualizado`,
      `Estado cambiado a: ${nuevoEstado}`,
      'TICKET', id,
    );

    await this.auditoria.log(userId, 'CAMBIAR_ESTADO_TICKET', 'Ticket', id, { estado: ticket.estado }, { estado: nuevoEstado });
    return updated;
  }

  async agregarComentario(ticketId: string, userId: string, mensaje: string, esInterno: boolean) {
    await this.findOne(ticketId);
    return this.prisma.ticketComentario.create({
      data: { ticketId, usuarioId: userId, mensaje, esInterno },
      include: { usuario: { select: { id: true, nombres: true, apellidos: true } } },
    });
  }

  async getKanban() {
    const estados = Object.values(EstadoTicket);
    const result: Record<string, unknown[]> = {};
    for (const estado of estados) {
      result[estado] = await this.prisma.ticket.findMany({
        where: { estado, deletedAt: null },
        include: INCLUDE_TICKET,
        orderBy: { createdAt: 'desc' },
        take: 50,
      });
    }
    return result;
  }
}
