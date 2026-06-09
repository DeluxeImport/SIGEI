import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { KpisService } from './kpis.service';
import { RequirePermissions } from '../common/decorators/permissions.decorator';

@ApiTags('KPIs')
@ApiBearerAuth()
@Controller('kpis')
export class KpisController {
  constructor(private readonly service: KpisService) {}

  @Get('equipos')
  @RequirePermissions('reportes.ver')
  kpisEquipos() { return this.service.kpisEquipos(); }

  @Get('mantenimiento')
  @RequirePermissions('reportes.ver')
  kpisMantenimiento() { return this.service.kpisMantenimiento(); }
}
