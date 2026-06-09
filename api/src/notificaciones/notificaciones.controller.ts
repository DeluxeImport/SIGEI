import { Controller, Get, Patch, Param, Query } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { NotificacionesService } from './notificaciones.service';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@ApiTags('Notificaciones')
@ApiBearerAuth()
@Controller('notificaciones')
export class NotificacionesController {
  constructor(private readonly service: NotificacionesService) {}

  @Get()
  findAll(@CurrentUser('sub') uid: string, @Query('page') page?: number, @Query('pageSize') pageSize?: number) {
    return this.service.findAll(uid, page, pageSize);
  }

  @Get('no-leidas')
  contarNoLeidas(@CurrentUser('sub') uid: string) {
    return this.service.contarNoLeidas(uid);
  }

  @Patch(':id/leer')
  marcarLeida(@Param('id') id: string, @CurrentUser('sub') uid: string) {
    return this.service.marcarLeida(id, uid);
  }

  @Patch('leer-todas')
  marcarTodasLeidas(@CurrentUser('sub') uid: string) {
    return this.service.marcarTodasLeidas(uid);
  }
}
