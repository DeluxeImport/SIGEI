import { IsOptional, IsString, IsBoolean, IsInt, Min } from 'class-validator';
import { Type, Transform } from 'class-transformer';

export class QueryUsersDto {
  @IsOptional() @IsString() q?: string;
  @IsOptional() @IsString() rolId?: string;
  @IsOptional() @IsString() areaId?: string;
  @IsOptional() @Transform(({ value }) => value === 'true') @IsBoolean() activo?: boolean;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) pageSize?: number;
}
