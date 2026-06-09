import { Controller, Get, Post, Put, Delete, Body, Param } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { UbicacionesService } from './ubicaciones.service';
import { RequirePermissions } from '../common/decorators/permissions.decorator';
import { TipoUbicacion } from '@prisma/client';

const PERM_GESTIONAR = 'catalogos.gestionar';

@ApiTags('Ubicaciones')
@ApiBearerAuth()
@Controller('ubicaciones')
export class UbicacionesController {
  constructor(private readonly service: UbicacionesService) {}
  @Get() findAll() { return this.service.findAll(); }
  @Get(':id') findOne(@Param('id') id: string) { return this.service.findOne(id); }
  @Post() @RequirePermissions(PERM_GESTIONAR) create(@Body() body: { nombre: string; tipo?: TipoUbicacion; parentId?: string; direccion?: string }) { return this.service.create(body); }
  @Put(':id') @RequirePermissions(PERM_GESTIONAR) update(@Param('id') id: string, @Body() body: { nombre?: string; tipo?: TipoUbicacion; direccion?: string }) { return this.service.update(id, body); }
  @Delete(':id') @RequirePermissions(PERM_GESTIONAR) remove(@Param('id') id: string) { return this.service.remove(id); }
}
