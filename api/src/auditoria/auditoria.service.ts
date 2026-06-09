import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { paginationParams, paginate } from '../common/utils/pagination.util';

@Injectable()
export class AuditoriaService {
  constructor(private readonly prisma: PrismaService) {}

  async log(
    usuarioId: string | null,
    accion: string,
    entidad: string,
    entidadId: string | null,
    datosAntes: unknown,
    datosDespues: unknown,
    ip?: string,
    userAgent?: string,
  ) {
    return this.prisma.auditLog.create({
      data: {
        usuarioId: usuarioId ?? undefined,
        accion,
        entidad,
        entidadId: entidadId ?? undefined,
        datosAntes: datosAntes as object ?? undefined,
        datosDespues: datosDespues as object ?? undefined,
        ip,
        userAgent,
      },
    });
  }

  async findAll(query: { page?: number; pageSize?: number; usuarioId?: string; entidad?: string; desde?: string; hasta?: string }) {
    const { page = 1, pageSize = 50, usuarioId, entidad, desde, hasta } = query;
    const { skip, take } = paginationParams(page, pageSize);

    const where: Record<string, unknown> = {};
    if (usuarioId) where['usuarioId'] = usuarioId;
    if (entidad) where['entidad'] = entidad;
    if (desde || hasta) {
      where['createdAt'] = {};
      if (desde) (where['createdAt'] as Record<string, Date>)['gte'] = new Date(desde);
      if (hasta) (where['createdAt'] as Record<string, Date>)['lte'] = new Date(hasta);
    }

    const [data, total] = await Promise.all([
      this.prisma.auditLog.findMany({
        where,
        include: { usuario: { select: { id: true, nombres: true, apellidos: true, email: true } } },
        skip,
        take,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.auditLog.count({ where }),
    ]);

    return paginate(data, total, page, pageSize);
  }
}
