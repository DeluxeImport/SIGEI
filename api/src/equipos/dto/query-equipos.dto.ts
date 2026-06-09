import { IsOptional, IsString, IsEnum, IsInt, Min } from 'class-validator';
import { Type } from 'class-transformer';
import { EstadoEquipo } from '@prisma/client';
import { EmptyToUndefined } from '../../common/decorators/empty-to-undefined.decorator';

export class QueryEquiposDto {
  @IsOptional() @IsString() q?: string;
  @IsOptional() @EmptyToUndefined() @IsEnum(EstadoEquipo) estado?: EstadoEquipo;
  @IsOptional() @IsString() categoriaId?: string;
  @IsOptional() @IsString() ubicacionId?: string;
  @IsOptional() @IsString() responsableId?: string;
  @IsOptional() @IsString() proveedorId?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) pageSize?: number;
}
