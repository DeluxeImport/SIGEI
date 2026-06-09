import { Injectable, BadRequestException, NotFoundException, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';
import { TipoAdjunto } from '@prisma/client';
import * as Minio from 'minio';

const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'application/pdf', 'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet']);
const MAX_SIZE = 10 * 1024 * 1024;

@Injectable()
export class ArchivosService implements OnModuleInit {
  private readonly minio: Minio.Client;
  private readonly bucket: string;

  constructor(private readonly prisma: PrismaService, private readonly config: ConfigService) {
    this.bucket = config.get('MINIO_BUCKET', 'sigei');
    this.minio = new Minio.Client({
      endPoint: config.get('MINIO_ENDPOINT', 'localhost'),
      port: Number.parseInt(config.get('MINIO_PORT', '9000'), 10),
      useSSL: config.get('MINIO_USE_SSL') === 'true',
      accessKey: config.get('MINIO_ACCESS_KEY', ''),
      secretKey: config.get('MINIO_SECRET_KEY', ''),
    });
  }

  async onModuleInit() {
    await this.ensureBucket();
  }

  private async ensureBucket() {
    try {
      const exists = await this.minio.bucketExists(this.bucket);
      if (!exists) await this.minio.makeBucket(this.bucket, 'us-east-1');
    } catch { /* ignore on startup */ }
  }

  async upload(file: Express.Multer.File, entidad: TipoAdjunto, entidadId: string, userId: string) {
    if (!ALLOWED_TYPES.has(file.mimetype)) {
      throw new BadRequestException('Tipo de archivo no permitido');
    }
    if (file.size > MAX_SIZE) {
      throw new BadRequestException('El archivo supera el tamaño máximo de 10MB');
    }

    const objectName = `${entidad.toLowerCase()}/${entidadId}/${Date.now()}-${file.originalname}`;
    await this.minio.putObject(this.bucket, objectName, file.buffer, file.size, { 'Content-Type': file.mimetype });

    return this.prisma.adjunto.create({
      data: {
        entidad,
        entidadId,
        nombreArchivo: file.originalname,
        url: objectName,
        mimeType: file.mimetype,
        tamano: file.size,
        subidoPorId: userId,
        equipoId: entidad === 'EQUIPO' ? entidadId : undefined,
        ticketId: entidad === 'TICKET' ? entidadId : undefined,
        comentarioId: entidad === 'COMENTARIO' ? entidadId : undefined,
      },
    });
  }

  async getUrl(objectName: string): Promise<string> {
    return this.minio.presignedGetObject(this.bucket, objectName, 60 * 60);
  }

  async findByEntidad(entidad: TipoAdjunto, entidadId: string) {
    return this.prisma.adjunto.findMany({ where: { entidad, entidadId }, orderBy: { createdAt: 'desc' } });
  }

  async getUrlForAdjunto(id: string) {
    const adj = await this.prisma.adjunto.findUnique({ where: { id } });
    if (!adj) throw new NotFoundException('Archivo no encontrado');
    const url = await this.getUrl(adj.url);
    return { url };
  }

  async remove(id: string) {
    const adj = await this.prisma.adjunto.findUnique({ where: { id } });
    if (!adj) return;
    try { await this.minio.removeObject(this.bucket, adj.url); } catch { /* ignore */ }
    return this.prisma.adjunto.delete({ where: { id } });
  }
}
