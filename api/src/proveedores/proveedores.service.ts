import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ProveedoresService {
  constructor(private readonly prisma: PrismaService) {}

  findAll() {
    return this.prisma.proveedor.findMany({ where: { deletedAt: null }, orderBy: { nombre: 'asc' } });
  }

  async findOne(id: string) {
    const p = await this.prisma.proveedor.findFirst({ where: { id, deletedAt: null } });
    if (!p) throw new NotFoundException('Proveedor no encontrado');
    return p;
  }

  create(data: { nombre: string; ruc?: string; contacto?: string; telefono?: string; email?: string }) {
    return this.prisma.proveedor.create({ data });
  }

  async update(id: string, data: { nombre?: string; ruc?: string; contacto?: string; telefono?: string; email?: string }) {
    await this.findOne(id);
    return this.prisma.proveedor.update({ where: { id }, data });
  }

  async remove(id: string) {
    await this.findOne(id);
    return this.prisma.proveedor.update({ where: { id }, data: { deletedAt: new Date() } });
  }
}
