import { IsEmail, IsString, IsOptional, IsBoolean } from 'class-validator';

export class UpdateUserDto {
  @IsOptional() @IsString() nombres?: string;
  @IsOptional() @IsString() apellidos?: string;
  @IsOptional() @IsEmail() email?: string;
  @IsOptional() @IsString() rolId?: string;
  @IsOptional() @IsString() areaId?: string;
  @IsOptional() @IsString() telefono?: string;
  @IsOptional() @IsBoolean() activo?: boolean;
}
