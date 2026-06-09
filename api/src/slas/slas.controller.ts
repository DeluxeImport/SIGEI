import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { PrismaService } from '../prisma/prisma.service';

@ApiTags('SLAs')
@ApiBearerAuth()
@Controller('slas')
export class SlasController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  findAll() {
    return this.prisma.sLA.findMany({ orderBy: { tiempoResolucionHoras: 'asc' } });
  }
}
