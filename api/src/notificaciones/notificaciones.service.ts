import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { NotificacionesGateway } from './notificaciones.gateway';
import { paginationParams, paginate } from '../common/utils/pagination.util';

@Injectable()
export class NotificacionesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly gateway: NotificacionesGateway,
  ) {}

  async crear(usuarioId: string, tipo: string, titulo: string, mensaje: string, entidad?: string, entidadId?: string) {
    const notif = await this.prisma.notificacion.create({
      data: { usuarioId, tipo, titulo, mensaje, entidad, entidadId },
    });
    this.gateway.enviarAUsuario(usuarioId, notif);
    return notif;
  }

  async findAll(usuarioId: string, page = 1, pageSize = 20) {
    const { skip, take } = paginationParams(page, pageSize);
    const where = { usuarioId };
    const [data, total] = await Promise.all([
      this.prisma.notificacion.findMany({ where, skip, take, orderBy: { createdAt: 'desc' } }),
      this.prisma.notificacion.count({ where }),
    ]);
    return paginate(data, total, page, pageSize);
  }

  async marcarLeida(id: string, usuarioId: string) {
    return this.prisma.notificacion.updateMany({
      where: { id, usuarioId },
      data: { leida: true },
    });
  }

  async marcarTodasLeidas(usuarioId: string) {
    return this.prisma.notificacion.updateMany({
      where: { usuarioId, leida: false },
      data: { leida: true },
    });
  }

  async contarNoLeidas(usuarioId: string) {
    return this.prisma.notificacion.count({ where: { usuarioId, leida: false } });
  }
}
