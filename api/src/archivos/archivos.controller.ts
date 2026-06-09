import { Controller, Post, Get, Delete, Param, Query, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiBearerAuth, ApiConsumes } from '@nestjs/swagger';
import { ArchivosService } from './archivos.service';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { TipoAdjunto } from '@prisma/client';

@ApiTags('Archivos')
@ApiBearerAuth()
@Controller('archivos')
export class ArchivosController {
  constructor(private readonly service: ArchivosService) {}

  @Post('upload')
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 10 * 1024 * 1024 } }))
  upload(
    @UploadedFile() file: Express.Multer.File,
    @Query('entidad') entidad: TipoAdjunto,
    @Query('entidadId') entidadId: string,
    @CurrentUser('sub') userId: string,
  ) {
    return this.service.upload(file, entidad, entidadId, userId);
  }

  @Get()
  findByEntidad(@Query('entidad') entidad: TipoAdjunto, @Query('entidadId') entidadId: string) {
    return this.service.findByEntidad(entidad, entidadId);
  }

  @Get(':id/url')
  getUrl(@Param('id') id: string) {
    return this.service.getUrlForAdjunto(id);
  }

  @Delete(':id')
  remove(@Param('id') id: string) { return this.service.remove(id); }
}
