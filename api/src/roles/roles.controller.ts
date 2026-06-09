import { Controller, Get, Post, Put, Param, Body } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { RolesService } from './roles.service';
import { RequirePermissions } from '../common/decorators/permissions.decorator';

@ApiTags('Roles')
@ApiBearerAuth()
@Controller('roles')
export class RolesController {
  constructor(private readonly service: RolesService) {}

  @Get()
  findAll() { return this.service.findAll(); }

  @Get('permisos')
  findAllPermisos() { return this.service.findAllPermisos(); }

  @Get(':id')
  findOne(@Param('id') id: string) { return this.service.findOne(id); }

  @Post()
  @RequirePermissions('roles.gestionar')
  create(@Body() body: { nombre: string; descripcion: string; permisoIds: string[] }) {
    return this.service.create(body.nombre, body.descripcion, body.permisoIds);
  }

  @Put(':id/permisos')
  @RequirePermissions('roles.gestionar')
  updatePermisos(@Param('id') id: string, @Body() body: { permisoIds: string[] }) {
    return this.service.updatePermisos(id, body.permisoIds);
  }
}
