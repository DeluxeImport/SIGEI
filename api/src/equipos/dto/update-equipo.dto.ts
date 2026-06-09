import { IsString, IsOptional, IsEnum, IsNumber, IsDateString, IsInt } from 'class-validator';
import { Transform } from 'class-transformer';
import { CondicionEquipo } from '@prisma/client';

const emptyToUndefined = Transform(({ value }) => (value === '' ? undefined : value));

export class UpdateEquipoDto {
  @emptyToUndefined @IsOptional() @IsString() nombre?: string;
  @emptyToUndefined @IsOptional() @IsString() descripcion?: string;
  @emptyToUndefined @IsOptional() @IsString() categoriaId?: string;
  @emptyToUndefined @IsOptional() @IsString() marca?: string;
  @emptyToUndefined @IsOptional() @IsString() modelo?: string;
  @emptyToUndefined @IsOptional() @IsString() numeroSerie?: string;
  @emptyToUndefined @IsOptional() @IsEnum(CondicionEquipo) condicion?: CondicionEquipo;
  @emptyToUndefined @IsOptional() @IsString() ubicacionId?: string;
  @emptyToUndefined @IsOptional() @IsString() responsableId?: string;
  @emptyToUndefined @IsOptional() @IsString() proveedorId?: string;
  @emptyToUndefined @IsOptional() @IsDateString() fechaAdquisicion?: string;
  @IsOptional() @IsNumber() valorAdquisicion?: number;
  @emptyToUndefined @IsOptional() @IsDateString() garantiaInicio?: string;
  @emptyToUndefined @IsOptional() @IsDateString() garantiaFin?: string;
  @IsOptional() @IsInt() vidaUtilMeses?: number;
  @emptyToUndefined @IsOptional() @IsString() observaciones?: string;
}
