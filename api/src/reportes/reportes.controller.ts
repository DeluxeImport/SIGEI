import { Controller, Get, Query, Res } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { Response } from 'express';
import { ReportesService } from './reportes.service';
import { RequirePermissions } from '../common/decorators/permissions.decorator';

const PERM_VER = 'reportes.ver';

@ApiTags('Reportes')
@ApiBearerAuth()
@Controller('reportes')
export class ReportesController {
  constructor(private readonly service: ReportesService) {}

  @Get('equipos/excel')
  @RequirePermissions(PERM_VER)
  async equiposExcel(
    @Query() filtros: { categoriaId?: string; ubicacionId?: string; estado?: string },
    @Res() res: Response,
  ) {
    const buf = await this.service.generarExcelEquipos(filtros);
    res.set({ 'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'Content-Disposition': 'attachment; filename="reporte-equipos.xlsx"' });
    res.send(buf);
  }

  @Get('equipos/pdf')
  @RequirePermissions(PERM_VER)
  async equiposPdf(
    @Query() filtros: { categoriaId?: string; ubicacionId?: string; estado?: string },
    @Res() res: Response,
  ) {
    const buf = await this.service.generarPdfEquipos(filtros);
    res.set({ 'Content-Type': 'application/pdf', 'Content-Disposition': 'attachment; filename="reporte-equipos.pdf"' });
    res.send(buf);
  }

  @Get('tickets/excel')
  @RequirePermissions(PERM_VER)
  async ticketsExcel(
    @Query() filtros: { desde?: string; hasta?: string; estado?: string },
    @Res() res: Response,
  ) {
    const buf = await this.service.generarExcelTickets(filtros);
    res.set({ 'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'Content-Disposition': 'attachment; filename="reporte-tickets.xlsx"' });
    res.send(buf);
  }
}
