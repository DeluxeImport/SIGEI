import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { EstadoEquipo, TipoEvento } from '@prisma/client';
import { CreateEquipoDto } from './dto/create-equipo.dto';
import { UpdateEquipoDto } from './dto/update-equipo.dto';
import { QueryEquiposDto } from './dto/query-equipos.dto';
import { paginationParams, paginate } from '../common/utils/pagination.util';
import { AuditoriaService } from '../auditoria/auditoria.service';
import * as QRCode from 'qrcode';
import { v4 as uuidv4 } from 'uuid';

const INCLUDE_EQUIPO = {
  categoria: { select: { id: true, nombre: true } },
  ubicacion: { select: { id: true, nombre: true } },
  responsable: { select: { id: true, nombres: true, apellidos: true, email: true } },
  proveedor: { select: { id: true, nombre: true } },
};

const TRANSICIONES_VALIDAS: Record<EstadoEquipo, EstadoEquipo[]> = {
  ACTIVO: [EstadoEquipo.EN_REPARACION, EstadoEquipo.INACTIVO],
  EN_REPARACION: [EstadoEquipo.ACTIVO, EstadoEquipo.INACTIVO],
  INACTIVO: [EstadoEquipo.ACTIVO, EstadoEquipo.EN_REPARACION],
};

@Injectable()
export class EquiposService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditoria: AuditoriaService,
  ) {}

  async findAll(query: QueryEquiposDto) {
    const { page = 1, pageSize = 20, q, estado, categoriaId, ubicacionId, responsableId, proveedorId } = query;
    const { skip, take } = paginationParams(page, pageSize);

    const where: Record<string, unknown> = { deletedAt: null };
    if (q) where['OR'] = [
      { nombre: { contains: q, mode: 'insensitive' } },
      { codigoInventario: { contains: q, mode: 'insensitive' } },
      { marca: { contains: q, mode: 'insensitive' } },
      { modelo: { contains: q, mode: 'insensitive' } },
      { numeroSerie: { contains: q, mode: 'insensitive' } },
    ];
    if (estado) where['estado'] = estado;
    if (categoriaId) where['categoriaId'] = categoriaId;
    if (ubicacionId) where['ubicacionId'] = ubicacionId;
    if (responsableId) where['responsableId'] = responsableId;
    if (proveedorId) where['proveedorId'] = proveedorId;

    const [data, total] = await Promise.all([
      this.prisma.equipo.findMany({ where, include: INCLUDE_EQUIPO, skip, take, orderBy: { createdAt: 'desc' } }),
      this.prisma.equipo.count({ where }),
    ]);
    return paginate(data, total, page, pageSize);
  }

  async findOne(id: string) {
    const equipo = await this.prisma.equipo.findFirst({
      where: { id, deletedAt: null },
      include: {
        ...INCLUDE_EQUIPO,
        historial: {
          include: { usuario: { select: { id: true, nombres: true, apellidos: true } } },
          orderBy: { createdAt: 'desc' },
          take: 20,
        },
        tickets: {
          where: { deletedAt: null },
          include: { tecnico: { select: { id: true, nombres: true, apellidos: true } } },
          orderBy: { createdAt: 'desc' },
          take: 10,
        },
      },
    });
    if (!equipo) throw new NotFoundException('Equipo no encontrado');
    return equipo;
  }

  async findByQR(codigoQR: string) {
    const equipo = await this.prisma.equipo.findFirst({
      where: { codigoQR, deletedAt: null },
      include: INCLUDE_EQUIPO,
    });
    if (!equipo) throw new NotFoundException('Equipo no encontrado con ese código QR');
    return equipo;
  }

  async create(dto: CreateEquipoDto, userId: string) {
    const codigoQR = dto.codigoQR || `QR-${uuidv4().slice(0, 8).toUpperCase()}`;
    const equipo = await this.prisma.equipo.create({
      data: {
        codigoInventario: dto.codigoInventario,
        nombre: dto.nombre,
        descripcion: dto.descripcion,
        categoriaId: dto.categoriaId,
        marca: dto.marca,
        modelo: dto.modelo,
        numeroSerie: dto.numeroSerie,
        condicion: dto.condicion,
        ubicacionId: dto.ubicacionId,
        responsableId: dto.responsableId,
        proveedorId: dto.proveedorId,
        fechaAdquisicion: dto.fechaAdquisicion ? new Date(dto.fechaAdquisicion) : undefined,
        valorAdquisicion: dto.valorAdquisicion,
        moneda: dto.moneda || 'PEN',
        garantiaInicio: dto.garantiaInicio ? new Date(dto.garantiaInicio) : undefined,
        garantiaFin: dto.garantiaFin ? new Date(dto.garantiaFin) : undefined,
        vidaUtilMeses: dto.vidaUtilMeses,
        codigoQR,
        observaciones: dto.observaciones,
      },
      include: INCLUDE_EQUIPO,
    });

    await this.prisma.historialEquipo.create({
      data: {
        equipoId: equipo.id,
        tipoEvento: TipoEvento.CAMBIO_ESTADO,
        estadoNuevo: equipo.estado,
        usuarioId: userId,
        comentario: 'Equipo registrado en el sistema',
      },
    });

    await this.auditoria.log(userId, 'CREAR_EQUIPO', 'Equipo', equipo.id, null, equipo);
    return equipo;
  }

  async update(id: string, dto: UpdateEquipoDto, userId: string) {
    const before = await this.findOne(id);
    const equipo = await this.prisma.equipo.update({
      where: { id },
      data: {
        nombre: dto.nombre,
        descripcion: dto.descripcion,
        categoriaId: dto.categoriaId,
        marca: dto.marca,
        modelo: dto.modelo,
        numeroSerie: dto.numeroSerie,
        condicion: dto.condicion,
        ubicacionId: dto.ubicacionId,
        responsableId: dto.responsableId,
        proveedorId: dto.proveedorId,
        fechaAdquisicion: dto.fechaAdquisicion ? new Date(dto.fechaAdquisicion) : undefined,
        valorAdquisicion: dto.valorAdquisicion,
        garantiaInicio: dto.garantiaInicio ? new Date(dto.garantiaInicio) : undefined,
        garantiaFin: dto.garantiaFin ? new Date(dto.garantiaFin) : undefined,
        vidaUtilMeses: dto.vidaUtilMeses,
        observaciones: dto.observaciones,
      },
      include: INCLUDE_EQUIPO,
    });

    if (dto.ubicacionId && dto.ubicacionId !== before.ubicacionId) {
      await this.prisma.historialEquipo.create({
        data: {
          equipoId: id,
          tipoEvento: TipoEvento.TRASLADO,
          ubicacionAnterior: before.ubicacion?.nombre,
          ubicacionNueva: equipo.ubicacion?.nombre,
          usuarioId: userId,
        },
      });
    }

    if (dto.responsableId && dto.responsableId !== before.responsableId) {
      await this.prisma.historialEquipo.create({
        data: { equipoId: id, tipoEvento: TipoEvento.ASIGNACION, usuarioId: userId },
      });
    }

    await this.auditoria.log(userId, 'EDITAR_EQUIPO', 'Equipo', id, before, equipo);
    return equipo;
  }

  async cambiarEstado(id: string, nuevoEstado: EstadoEquipo, userId: string, comentario?: string) {
    const equipo = await this.findOne(id);
    const transiciones = TRANSICIONES_VALIDAS[equipo.estado];
    if (!transiciones.includes(nuevoEstado)) {
      throw new BadRequestException(
        `Transición inválida: ${equipo.estado} → ${nuevoEstado}. Permitidas: ${transiciones.join(', ')}`,
      );
    }

    const updated = await this.prisma.equipo.update({
      where: { id },
      data: { estado: nuevoEstado, fechaBaja: nuevoEstado === EstadoEquipo.INACTIVO ? new Date() : undefined },
      include: INCLUDE_EQUIPO,
    });

    await this.prisma.historialEquipo.create({
      data: {
        equipoId: id,
        tipoEvento: TipoEvento.CAMBIO_ESTADO,
        estadoAnterior: equipo.estado,
        estadoNuevo: nuevoEstado,
        usuarioId: userId,
        comentario,
      },
    });

    await this.auditoria.log(userId, 'CAMBIAR_ESTADO_EQUIPO', 'Equipo', id, { estado: equipo.estado }, { estado: nuevoEstado });
    return updated;
  }

  async remove(id: string, userId: string, motivoBaja?: string) {
    const equipo = await this.findOne(id);
    await this.prisma.equipo.update({
      where: { id },
      data: { deletedAt: new Date(), estado: EstadoEquipo.INACTIVO, fechaBaja: new Date(), motivoBaja },
    });
    await this.prisma.historialEquipo.create({
      data: { equipoId: id, tipoEvento: TipoEvento.BAJA, estadoAnterior: equipo.estado, estadoNuevo: 'INACTIVO', usuarioId: userId, comentario: motivoBaja },
    });
    await this.auditoria.log(userId, 'BAJA_EQUIPO', 'Equipo', id, equipo, null);
    return { message: 'Equipo dado de baja correctamente' };
  }

  async generarQR(id: string): Promise<string> {
    const equipo = await this.findOne(id);
    return QRCode.toDataURL(equipo.codigoQR || equipo.codigoInventario);
  }

  async getHistorial(id: string) {
    await this.findOne(id);
    return this.prisma.historialEquipo.findMany({
      where: { equipoId: id },
      include: { usuario: { select: { id: true, nombres: true, apellidos: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }
}
