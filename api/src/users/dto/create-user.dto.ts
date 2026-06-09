import { IsEmail, IsString, MinLength, IsOptional } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateUserDto {
  @ApiProperty() @IsString() nombres: string;
  @ApiProperty() @IsString() apellidos: string;
  @ApiProperty() @IsEmail() email: string;
  @ApiProperty() @IsString() @MinLength(8) password: string;
  @ApiProperty() @IsString() rolId: string;
  @ApiProperty({ required: false }) @IsOptional() @IsString() areaId?: string;
  @ApiProperty({ required: false }) @IsOptional() @IsString() telefono?: string;
}
