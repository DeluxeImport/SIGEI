import { IsString, IsEnum, IsOptional } from 'class-validator';
import { TipoTicket, PrioridadTicket } from '@prisma/client';

export class CreateTicketDto {
  @IsString() equipoId: string;
  @IsEnum(TipoTicket) tipo: TipoTicket;
  @IsString() titulo: string;
  @IsOptional() @IsString() descripcion?: string;
  @IsEnum(PrioridadTicket) prioridad: PrioridadTicket;
}
