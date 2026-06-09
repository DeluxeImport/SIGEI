import { Controller, Get, Post, Put, Delete, Body, Param } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { MantenimientoService } from './mantenimiento.service';
import { RequirePermissions } from '../common/decorators/permissions.decorator';
import { CreateMantenimientoDto } from './dto/create-mantenimiento.dto';
import { UpdateMantenimientoDto } from './dto/update-mantenimiento.dto';

const PERM_GESTIONAR = 'mantenimiento.gestionar';

@ApiTags('Mantenimiento')
@ApiBearerAuth()
@Controller('mantenimientos')
export class MantenimientoController {
  constructor(private readonly service: MantenimientoService) {}

  @Get()
  findAll() { return this.service.findAll(); }

  @Get(':id')
  findOne(@Param('id') id: string) { return this.service.findOne(id); }

  @Post()
  @RequirePermissions(PERM_GESTIONAR)
  create(@Body() dto: CreateMantenimientoDto) {
    return this.service.create(dto);
  }

  @Put(':id')
  @RequirePermissions(PERM_GESTIONAR)
  update(@Param('id') id: string, @Body() dto: UpdateMantenimientoDto) {
    return this.service.update(id, dto);
  }

  @Delete(':id')
  @RequirePermissions(PERM_GESTIONAR)
  remove(@Param('id') id: string) { return this.service.remove(id); }
}
