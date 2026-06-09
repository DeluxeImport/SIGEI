import { IsString, IsOptional, IsEnum, IsNumber, IsDateString, IsInt } from 'class-validator';
import { Transform } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';
import { CondicionEquipo } from '@prisma/client';

const emptyToUndefined = Transform(({ value }) => (value === '' ? undefined : value));

export class CreateEquipoDto {
  @ApiProperty() @IsString() codigoInventario: string;
  @ApiProperty() @IsString() nombre: string;
  @ApiProperty() @IsString() categoriaId: string;
  @ApiProperty({ required: false }) @emptyToUndefined @IsOptional() @IsString() descripcion?: string;
  @ApiProperty({ required: false }) @emptyToUndefined @IsOptional() @IsString() marca?: string;
  @ApiProperty({ required: false }) @emptyToUndefined @IsOptional() @IsString() modelo?: string;
  @ApiProperty({ required: false }) @emptyToUndefined @IsOptional() @IsString() numeroSerie?: string;
  @ApiProperty({ enum: CondicionEquipo, required: false }) @emptyToUndefined @IsOptional() @IsEnum(CondicionEquipo) condicion?: CondicionEquipo;
  @ApiProperty({ required: false }) @emptyToUndefined @IsOptional() @IsString() ubicacionId?: string;
  @ApiProperty({ required: false }) @emptyToUndefined @IsOptional() @IsString() responsableId?: string;
  @ApiProperty({ required: false }) @emptyToUndefined @IsOptional() @IsString() proveedorId?: string;
  @ApiProperty({ required: false }) @emptyToUndefined @IsOptional() @IsDateString() fechaAdquisicion?: string;
  @ApiProperty({ required: false }) @IsOptional() @IsNumber() valorAdquisicion?: number;
  @ApiProperty({ required: false }) @emptyToUndefined @IsOptional() @IsString() moneda?: string;
  @ApiProperty({ required: false }) @emptyToUndefined @IsOptional() @IsDateString() garantiaInicio?: string;
  @ApiProperty({ required: false }) @emptyToUndefined @IsOptional() @IsDateString() garantiaFin?: string;
  @ApiProperty({ required: false }) @IsOptional() @IsInt() vidaUtilMeses?: number;
  @ApiProperty({ required: false }) @emptyToUndefined @IsOptional() @IsString() codigoQR?: string;
  @ApiProperty({ required: false }) @emptyToUndefined @IsOptional() @IsString() observaciones?: string;
}
