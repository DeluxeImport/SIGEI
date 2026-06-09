import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import * as XLSX from 'xlsx';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

import { TDocumentDefinitions } from 'pdfmake/interfaces';
import pdfMake = require('pdfmake/build/pdfmake');
import pdfFonts = require('pdfmake/build/vfs_fonts');
// pdfmake 0.2.x: vfs_fonts exports the vfs object directly via module.exports
(pdfMake as { vfs: unknown }).vfs = pdfFonts;

const FMT_FECHA_HORA = 'dd/MM/yyyy HH:mm';

@Injectable()
export class ReportesService {
  constructor(private readonly prisma: PrismaService) {}

  async getEquiposData(filtros: { categoriaId?: string; ubicacionId?: string; estado?: string }) {
    const where: Record<string, unknown> = { deletedAt: null };
    if (filtros.estado) where['estado'] = filtros.estado;
    if (filtros.categoriaId) where['categoriaId'] = filtros.categoriaId;
    if (filtros.ubicacionId) where['ubicacionId'] = filtros.ubicacionId;

    return this.prisma.equipo.findMany({
      where,
      include: {
        categoria: { select: { nombre: true } },
        ubicacion: { select: { nombre: true } },
        responsable: { select: { nombres: true, apellidos: true } },
        proveedor: { select: { nombre: true } },
      },
      orderBy: { codigoInventario: 'asc' },
    });
  }

  async getTicketsData(filtros: { desde?: string; hasta?: string; estado?: string }) {
    const where: Record<string, unknown> = { deletedAt: null };
    if (filtros.estado) where['estado'] = filtros.estado;
    if (filtros.desde || filtros.hasta) {
      where['createdAt'] = {};
      if (filtros.desde) (where['createdAt'] as Record<string, Date>)['gte'] = new Date(filtros.desde);
      if (filtros.hasta) (where['createdAt'] as Record<string, Date>)['lte'] = new Date(filtros.hasta);
    }

    return this.prisma.ticket.findMany({
      where,
      include: {
        equipo: { select: { nombre: true, codigoInventario: true } },
        solicitante: { select: { nombres: true, apellidos: true } },
        tecnico: { select: { nombres: true, apellidos: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async generarExcelEquipos(filtros: { categoriaId?: string; ubicacionId?: string; estado?: string }): Promise<Buffer> {
    const equipos = await this.getEquiposData(filtros);

    const wb = XLSX.utils.book_new();
    const rows = equipos.map(e => ({
      'Código': e.codigoInventario,
      'Nombre': e.nombre,
      'Categoría': e.categoria.nombre,
      'Marca': e.marca || '',
      'Modelo': e.modelo || '',
      'N° Serie': e.numeroSerie || '',
      'Estado': e.estado,
      'Condición': e.condicion,
      'Ubicación': e.ubicacion?.nombre || '',
      'Responsable': e.responsable ? `${e.responsable.nombres} ${e.responsable.apellidos}` : '',
      'Proveedor': e.proveedor?.nombre || '',
      'Valor (S/)': e.valorAdquisicion ? Number(e.valorAdquisicion) : '',
      'Garantía Fin': e.garantiaFin ? format(e.garantiaFin, 'dd/MM/yyyy') : '',
      'Fecha Adquisición': e.fechaAdquisicion ? format(e.fechaAdquisicion, 'dd/MM/yyyy') : '',
    }));

    const ws = XLSX.utils.json_to_sheet(rows);
    ws['!cols'] = Object.keys(rows[0] || {}).map(() => ({ wch: 18 }));
    XLSX.utils.book_append_sheet(wb, ws, 'Equipos');

    return XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
  }

  async generarExcelTickets(filtros: { desde?: string; hasta?: string; estado?: string }): Promise<Buffer> {
    const tickets = await this.getTicketsData(filtros);

    const wb = XLSX.utils.book_new();
    const rows = tickets.map(t => ({
      'Código': t.codigo,
      'Equipo': t.equipo.nombre,
      'Tipo': t.tipo,
      'Título': t.titulo,
      'Prioridad': t.prioridad,
      'Estado': t.estado,
      'Solicitante': `${t.solicitante.nombres} ${t.solicitante.apellidos}`,
      'Técnico': t.tecnico ? `${t.tecnico.nombres} ${t.tecnico.apellidos}` : '',
      'Costo (S/)': t.costo ? Number(t.costo) : '',
      'Fecha Creación': format(t.createdAt, FMT_FECHA_HORA),
      'Fecha Límite': t.fechaLimite ? format(t.fechaLimite, FMT_FECHA_HORA) : '',
      'Fecha Cierre': t.fechaCierre ? format(t.fechaCierre, FMT_FECHA_HORA) : '',
    }));

    const ws = XLSX.utils.json_to_sheet(rows);
    ws['!cols'] = Object.keys(rows[0] || {}).map(() => ({ wch: 18 }));
    XLSX.utils.book_append_sheet(wb, ws, 'Tickets');
    return XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
  }

  async generarPdfEquipos(filtros: { categoriaId?: string; ubicacionId?: string; estado?: string }): Promise<Buffer> {
    const equipos = await this.getEquiposData(filtros);
    const fecha = format(new Date(), "dd 'de' MMMM yyyy", { locale: es });

    const docDef: TDocumentDefinitions = {
      pageSize: 'A4',
      pageOrientation: 'landscape',
      content: [
        { text: 'SIGEI - Reporte de Inventario de Equipos', style: 'titulo' },
        { text: `Generado el ${fecha}`, style: 'subtitulo' },
        { text: `Total de equipos: ${equipos.length}`, margin: [0, 0, 0, 10] },
        {
          table: {
            headerRows: 1,
            widths: ['auto', '*', 'auto', 'auto', 'auto', 'auto', 'auto'],
            body: [
              [
                { text: 'Código', style: 'th' },
                { text: 'Nombre', style: 'th' },
                { text: 'Categoría', style: 'th' },
                { text: 'Estado', style: 'th' },
                { text: 'Ubicación', style: 'th' },
                { text: 'Responsable', style: 'th' },
                { text: 'Valor S/', style: 'th' },
              ],
              ...equipos.map((e, i) => [
                { text: e.codigoInventario, fillColor: i % 2 === 0 ? '#F9FAFB' : undefined },
                { text: e.nombre, fillColor: i % 2 === 0 ? '#F9FAFB' : undefined },
                { text: e.categoria.nombre, fillColor: i % 2 === 0 ? '#F9FAFB' : undefined },
                { text: e.estado, fillColor: i % 2 === 0 ? '#F9FAFB' : undefined },
                { text: e.ubicacion?.nombre || '-', fillColor: i % 2 === 0 ? '#F9FAFB' : undefined },
                { text: e.responsable ? `${e.responsable.nombres} ${e.responsable.apellidos}` : '-', fillColor: i % 2 === 0 ? '#F9FAFB' : undefined },
                { text: e.valorAdquisicion ? `S/ ${Number(e.valorAdquisicion).toLocaleString('es-PE')}` : '-', fillColor: i % 2 === 0 ? '#F9FAFB' : undefined },
              ]),
            ],
          },
        },
      ],
      styles: {
        titulo: { fontSize: 16, bold: true, color: '#1F4E79', margin: [0, 0, 0, 4] },
        subtitulo: { fontSize: 10, color: '#6B7280', margin: [0, 0, 0, 12] },
        th: { bold: true, fillColor: '#1F4E79', color: '#FFFFFF', fontSize: 9 },
      },
      defaultStyle: { fontSize: 8 },
    };

    return new Promise((resolve, reject) => {
      try {
        const pdf = pdfMake.createPdf(docDef);
        pdf.getBuffer(resolve);
      } catch (err) {
        reject(err);
      }
    });
  }
}
