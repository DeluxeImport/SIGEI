import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { TipoUbicacion } from '@prisma/client';

@Injectable()
export class UbicacionesService {
  constructor(private readonly prisma: PrismaService) {}

  findAll() {
    return this.prisma.ubicacion.findMany({
      where: { deletedAt: null },
      include: { parent: true, hijos: { where: { deletedAt: null } } },
      orderBy: { nombre: 'asc' },
    });
  }

  async findOne(id: string) {
    const u = await this.prisma.ubicacion.findFirst({ where: { id, deletedAt: null } });
    if (!u) throw new NotFoundException('Ubicación no encontrada');
    return u;
  }

  create(data: { nombre: string; tipo?: TipoUbicacion; parentId?: string; direccion?: string }) {
    return this.prisma.ubicacion.create({ data });
  }

  async update(id: string, data: { nombre?: string; tipo?: TipoUbicacion; parentId?: string; direccion?: string }) {
    await this.findOne(id);
    return this.prisma.ubicacion.update({ where: { id }, data });
  }

  async remove(id: string) {
    await this.findOne(id);
    return this.prisma.ubicacion.update({ where: { id }, data: { deletedAt: new Date() } });
  }
}
