import { Controller, Get, Post, Put, Delete, Body, Param } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { CategoriasService } from './categorias.service';
import { RequirePermissions } from '../common/decorators/permissions.decorator';

const PERM_GESTIONAR = 'catalogos.gestionar';

@ApiTags('Categorías')
@ApiBearerAuth()
@Controller('categorias')
export class CategoriasController {
  constructor(private readonly service: CategoriasService) {}
  @Get() findAll() { return this.service.findAll(); }
  @Get(':id') findOne(@Param('id') id: string) { return this.service.findOne(id); }
  @Post() @RequirePermissions(PERM_GESTIONAR) create(@Body() body: { nombre: string; descripcion?: string; parentId?: string }) { return this.service.create(body); }
  @Put(':id') @RequirePermissions(PERM_GESTIONAR) update(@Param('id') id: string, @Body() body: { nombre?: string; descripcion?: string; parentId?: string }) { return this.service.update(id, body); }
  @Delete(':id') @RequirePermissions(PERM_GESTIONAR) remove(@Param('id') id: string) { return this.service.remove(id); }
}
