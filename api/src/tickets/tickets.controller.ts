import { Controller, Get, Post, Patch, Body, Param, Query } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { TicketsService } from './tickets.service';
import { CreateTicketDto } from './dto/create-ticket.dto';
import { QueryTicketsDto } from './dto/query-tickets.dto';
import { RequirePermissions } from '../common/decorators/permissions.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { EstadoTicket } from '@prisma/client';

const PERM_VER = 'tickets.ver';

@ApiTags('Tickets')
@ApiBearerAuth()
@Controller('tickets')
export class TicketsController {
  constructor(private readonly service: TicketsService) {}

  @Get()
  @RequirePermissions(PERM_VER)
  findAll(@Query() query: QueryTicketsDto) {
    return this.service.findAll(query);
  }

  @Get('kanban')
  @RequirePermissions(PERM_VER)
  getKanban() {
    return this.service.getKanban();
  }

  @Get(':id')
  @RequirePermissions(PERM_VER)
  findOne(@Param('id') id: string) {
    return this.service.findOne(id);
  }

  @Post()
  @RequirePermissions('tickets.crear')
  create(@Body() dto: CreateTicketDto, @CurrentUser('sub') userId: string) {
    return this.service.create(dto, userId);
  }

  @Patch(':id/asignar')
  @RequirePermissions('tickets.asignar')
  asignar(@Param('id') id: string, @Body() body: { tecnicoId: string }, @CurrentUser('sub') userId: string) {
    return this.service.asignar(id, body.tecnicoId, userId);
  }

  @Patch(':id/estado')
  @RequirePermissions('tickets.atender')
  cambiarEstado(
    @Param('id') id: string,
    @Body() body: { estado: EstadoTicket; comentario?: string; costo?: number; solucion?: string },
    @CurrentUser('sub') userId: string,
    @CurrentUser('permisos') permisos: string[],
  ) {
    return this.service.cambiarEstado(id, body.estado, userId, permisos, body.comentario, body.costo, body.solucion);
  }

  @Post(':id/comentarios')
  @RequirePermissions(PERM_VER)
  agregarComentario(
    @Param('id') ticketId: string,
    @Body() body: { mensaje: string; esInterno?: boolean },
    @CurrentUser('sub') userId: string,
  ) {
    return this.service.agregarComentario(ticketId, userId, body.mensaje, body.esInterno ?? false);
  }
}
