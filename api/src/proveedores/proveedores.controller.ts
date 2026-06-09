import { Controller, Get, Post, Put, Delete, Body, Param } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { ProveedoresService } from './proveedores.service';
import { RequirePermissions } from '../common/decorators/permissions.decorator';

const PERM_GESTIONAR = 'catalogos.gestionar';

@ApiTags('Proveedores')
@ApiBearerAuth()
@Controller('proveedores')
export class ProveedoresController {
  constructor(private readonly service: ProveedoresService) {}
  @Get() findAll() { return this.service.findAll(); }
  @Get(':id') findOne(@Param('id') id: string) { return this.service.findOne(id); }
  @Post() @RequirePermissions(PERM_GESTIONAR) create(@Body() body: { nombre: string; ruc?: string; contacto?: string; telefono?: string; email?: string }) { return this.service.create(body); }
  @Put(':id') @RequirePermissions(PERM_GESTIONAR) update(@Param('id') id: string, @Body() body: { nombre?: string; ruc?: string; contacto?: string; telefono?: string; email?: string }) { return this.service.update(id, body); }
  @Delete(':id') @RequirePermissions(PERM_GESTIONAR) remove(@Param('id') id: string) { return this.service.remove(id); }
}
