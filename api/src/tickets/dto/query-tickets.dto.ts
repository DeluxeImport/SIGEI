import { IsOptional, IsString, IsEnum, IsInt, Min } from 'class-validator';
import { Type } from 'class-transformer';
import { EstadoTicket, PrioridadTicket, TipoTicket } from '@prisma/client';
import { EmptyToUndefined } from '../../common/decorators/empty-to-undefined.decorator';

export class QueryTicketsDto {
  @IsOptional() @IsString() q?: string;
  @IsOptional() @EmptyToUndefined() @IsEnum(EstadoTicket) estado?: EstadoTicket;
  @IsOptional() @EmptyToUndefined() @IsEnum(PrioridadTicket) prioridad?: PrioridadTicket;
  @IsOptional() @EmptyToUndefined() @IsEnum(TipoTicket) tipo?: TipoTicket;
  @IsOptional() @IsString() equipoId?: string;
  @IsOptional() @IsString() tecnicoId?: string;
  @IsOptional() @IsString() solicitanteId?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) pageSize?: number;
}
