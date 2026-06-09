import { Module } from '@nestjs/common';
import { SlasController } from './slas.controller';
import { PrismaModule } from '../prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  controllers: [SlasController],
})
export class SlasModule {}
