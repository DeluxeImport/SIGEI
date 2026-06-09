import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class CategoriasService {
  constructor(private readonly prisma: PrismaService) {}

  findAll() {
    return this.prisma.categoria.findMany({
      where: { deletedAt: null },
      include: { parent: true, hijos: { where: { deletedAt: null } } },
      orderBy: { nombre: 'asc' },
    });
  }

  async findOne(id: string) {
    const c = await this.prisma.categoria.findFirst({ where: { id, deletedAt: null } });
    if (!c) throw new NotFoundException('Categoría no encontrada');
    return c;
  }

  create(data: { nombre: string; descripcion?: string; parentId?: string }) {
    return this.prisma.categoria.create({ data });
  }

  async update(id: string, data: { nombre?: string; descripcion?: string; parentId?: string }) {
    await this.findOne(id);
    return this.prisma.categoria.update({ where: { id }, data });
  }

  async remove(id: string) {
    await this.findOne(id);
    return this.prisma.categoria.update({ where: { id }, data: { deletedAt: new Date() } });
  }
}
