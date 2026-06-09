import { Controller, Get, Query } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { AuditoriaService } from './auditoria.service';
import { RequirePermissions } from '../common/decorators/permissions.decorator';

@ApiTags('Auditoría')
@ApiBearerAuth()
@Controller('auditoria')
export class AuditoriaController {
  constructor(private readonly service: AuditoriaService) {}

  @Get()
  @RequirePermissions('auditoria.ver')
  findAll(@Query() query: { page?: number; pageSize?: number; usuarioId?: string; entidad?: string; desde?: string; hasta?: string }) {
    return this.service.findAll(query);
  }
}
