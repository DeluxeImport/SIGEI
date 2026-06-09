import { IsEmail, IsString, MinLength, IsOptional } from 'class-validator';

export class RegisterDto {
  @IsString() nombres: string;
  @IsString() apellidos: string;
  @IsEmail() email: string;
  @IsString() @MinLength(8) password: string;
  @IsString() rolId: string;
  @IsOptional() @IsString() areaId?: string;
}
