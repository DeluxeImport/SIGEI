import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import * as argon2 from 'argon2';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { QueryUsersDto } from './dto/query-users.dto';
import { paginationParams, paginate } from '../common/utils/pagination.util';

const SELECT_USER = {
  id: true, nombres: true, apellidos: true, email: true,
  telefono: true, activo: true, twoFactorEnabled: true,
  ultimoAcceso: true, createdAt: true, updatedAt: true,
  rol: { select: { id: true, nombre: true } },
  area: { select: { id: true, nombre: true } },
};

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(query: QueryUsersDto) {
    const { page = 1, pageSize = 20, q, rolId, activo, areaId } = query;
    const { skip, take } = paginationParams(page, pageSize);

    const where: Record<string, unknown> = { deletedAt: null };
    if (q) where['OR'] = [
      { nombres: { contains: q, mode: 'insensitive' } },
      { apellidos: { contains: q, mode: 'insensitive' } },
      { email: { contains: q, mode: 'insensitive' } },
    ];
    if (rolId) where['rolId'] = rolId;
    if (activo !== undefined) where['activo'] = activo;
    if (areaId) where['areaId'] = areaId;

    const [data, total] = await Promise.all([
      this.prisma.usuario.findMany({ where, select: SELECT_USER, skip, take, orderBy: { createdAt: 'desc' } }),
      this.prisma.usuario.count({ where }),
    ]);

    return paginate(data, total, page, pageSize);
  }

  async findOne(id: string) {
    const user = await this.prisma.usuario.findFirst({ where: { id, deletedAt: null }, select: SELECT_USER });
    if (!user) throw new NotFoundException('Usuario no encontrado');
    return user;
  }

  async create(dto: CreateUserDto) {
    const exists = await this.prisma.usuario.findUnique({ where: { email: dto.email } });
    if (exists) throw new ConflictException('El email ya está registrado');

    const passwordHash = await argon2.hash(dto.password);
    return this.prisma.usuario.create({
      data: {
        nombres: dto.nombres,
        apellidos: dto.apellidos,
        email: dto.email,
        passwordHash,
        rolId: dto.rolId,
        areaId: dto.areaId,
        telefono: dto.telefono,
      },
      select: SELECT_USER,
    });
  }

  async update(id: string, dto: UpdateUserDto) {
    await this.findOne(id);
    if (dto.email) {
      const exists = await this.prisma.usuario.findFirst({ where: { email: dto.email, NOT: { id } } });
      if (exists) throw new ConflictException('El email ya está en uso');
    }
    return this.prisma.usuario.update({
      where: { id },
      data: {
        nombres: dto.nombres,
        apellidos: dto.apellidos,
        email: dto.email,
        rolId: dto.rolId,
        areaId: dto.areaId,
        telefono: dto.telefono,
        activo: dto.activo,
      },
      select: SELECT_USER,
    });
  }

  async remove(id: string) {
    await this.findOne(id);
    await this.prisma.usuario.update({ where: { id }, data: { deletedAt: new Date(), activo: false } });
    return { message: 'Usuario eliminado' };
  }

  async toggleActivo(id: string) {
    const user = await this.findOne(id);
    return this.prisma.usuario.update({
      where: { id },
      data: { activo: !user.activo },
      select: SELECT_USER,
    });
  }
}
