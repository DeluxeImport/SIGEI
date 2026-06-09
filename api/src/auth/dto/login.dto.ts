import { IsEmail, IsString, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class LoginDto {
  @ApiProperty({ example: 'admin@sigei.pe' })
  @IsEmail()
  email: string;

  @ApiProperty({ example: 'Sigei2026!' })
  @IsString()
  @MinLength(6)
  password: string;
}
