import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class RolesService {
  constructor(private readonly prisma: PrismaService) {}

  findAll() {
    return this.prisma.rol.findMany({
      include: { permisos: { include: { permiso: true } } },
      orderBy: { nombre: 'asc' },
    });
  }

  async findOne(id: string) {
    const rol = await this.prisma.rol.findUnique({
      where: { id },
      include: { permisos: { include: { permiso: true } } },
    });
    if (!rol) throw new NotFoundException('Rol no encontrado');
    return rol;
  }

  async create(nombre: string, descripcion: string, permisoIds: string[]) {
    return this.prisma.rol.create({
      data: {
        nombre,
        descripcion,
        permisos: { create: permisoIds.map(id => ({ permisoId: id })) },
      },
      include: { permisos: { include: { permiso: true } } },
    });
  }

  async updatePermisos(rolId: string, permisoIds: string[]) {
    await this.findOne(rolId);
    await this.prisma.rolPermiso.deleteMany({ where: { rolId } });
    await this.prisma.rolPermiso.createMany({
      data: permisoIds.map(permisoId => ({ rolId, permisoId })),
    });
    return this.findOne(rolId);
  }

  findAllPermisos() {
    return this.prisma.permiso.findMany({ orderBy: { codigo: 'asc' } });
  }
}
