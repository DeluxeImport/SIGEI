import { IsString, IsOptional, IsEnum, IsInt, Min, IsDateString, IsBoolean } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { FrecuenciaMantenimiento } from '@prisma/client';
import { EmptyToUndefined } from '../../common/decorators/empty-to-undefined.decorator';

export class CreateMantenimientoDto {
  @ApiProperty() @IsString() nombre: string;
  @ApiProperty({ required: false }) @EmptyToUndefined() @IsOptional() @IsString() descripcion?: string;
  @ApiProperty({ enum: FrecuenciaMantenimiento }) @IsEnum(FrecuenciaMantenimiento) frecuencia: FrecuenciaMantenimiento;
  @ApiProperty({ required: false }) @IsOptional() @IsInt() @Min(1) intervaloDias?: number;
  @ApiProperty() @IsDateString() proximaFecha: string;
  @ApiProperty({ required: false }) @EmptyToUndefined() @IsOptional() @IsString() equipoId?: string;
  @ApiProperty({ required: false }) @EmptyToUndefined() @IsOptional() @IsString() categoriaId?: string;
  @ApiProperty({ required: false }) @IsOptional() @IsBoolean() generaTicketAutomatico?: boolean;
  @ApiProperty({ required: false }) @IsOptional() @IsBoolean() activo?: boolean;
}
