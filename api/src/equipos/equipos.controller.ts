import { Controller, Get, Post, Put, Patch, Delete, Body, Param, Query } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { EstadoEquipo } from '@prisma/client';
import { EquiposService } from './equipos.service';
import { CreateEquipoDto } from './dto/create-equipo.dto';
import { UpdateEquipoDto } from './dto/update-equipo.dto';
import { QueryEquiposDto } from './dto/query-equipos.dto';
import { RequirePermissions } from '../common/decorators/permissions.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';

const PERM_VER = 'equipos.ver';

@ApiTags('Equipos')
@ApiBearerAuth()
@Controller('equipos')
export class EquiposController {
  constructor(private readonly service: EquiposService) {}

  @Get()
  @RequirePermissions(PERM_VER)
  findAll(@Query() query: QueryEquiposDto) {
    return this.service.findAll(query);
  }

  @Get('qr/:codigo')
  @RequirePermissions(PERM_VER)
  findByQR(@Param('codigo') codigo: string) {
    return this.service.findByQR(codigo);
  }

  @Get(':id')
  @RequirePermissions(PERM_VER)
  findOne(@Param('id') id: string) {
    return this.service.findOne(id);
  }

  @Get(':id/historial')
  @RequirePermissions(PERM_VER)
  getHistorial(@Param('id') id: string) {
    return this.service.getHistorial(id);
  }

  @Get(':id/qr')
  @RequirePermissions(PERM_VER)
  generarQR(@Param('id') id: string) {
    return this.service.generarQR(id);
  }

  @Post()
  @RequirePermissions('equipos.crear')
  create(@Body() dto: CreateEquipoDto, @CurrentUser('sub') userId: string) {
    return this.service.create(dto, userId);
  }

  @Put(':id')
  @RequirePermissions('equipos.editar')
  update(@Param('id') id: string, @Body() dto: UpdateEquipoDto, @CurrentUser('sub') userId: string) {
    return this.service.update(id, dto, userId);
  }

  @Patch(':id/estado')
  @RequirePermissions('equipos.estado')
  cambiarEstado(
    @Param('id') id: string,
    @Body() body: { estado: EstadoEquipo; comentario?: string },
    @CurrentUser('sub') userId: string,
  ) {
    return this.service.cambiarEstado(id, body.estado, userId, body.comentario);
  }

  @Delete(':id')
  @RequirePermissions('equipos.eliminar')
  remove(
    @Param('id') id: string,
    @Body() body: { motivoBaja?: string },
    @CurrentUser('sub') userId: string,
  ) {
    return this.service.remove(id, userId, body.motivoBaja);
  }
}
