import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ThrottlerModule } from '@nestjs/throttler';
import { BullModule } from '@nestjs/bullmq';
import { ScheduleModule } from '@nestjs/schedule';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { RolesModule } from './roles/roles.module';
import { EquiposModule } from './equipos/equipos.module';
import { CategoriasModule } from './categorias/categorias.module';
import { UbicacionesModule } from './ubicaciones/ubicaciones.module';
import { ProveedoresModule } from './proveedores/proveedores.module';
import { TicketsModule } from './tickets/tickets.module';
import { MantenimientoModule } from './mantenimiento/mantenimiento.module';
import { NotificacionesModule } from './notificaciones/notificaciones.module';
import { AuditoriaModule } from './auditoria/auditoria.module';
import { KpisModule } from './kpis/kpis.module';
import { ReportesModule } from './reportes/reportes.module';
import { ArchivosModule } from './archivos/archivos.module';
import { SlasModule } from './slas/slas.module';
import { CloudflareThrottlerGuard } from './common/guards/cloudflare-throttler.guard';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ThrottlerModule.forRoot([{ ttl: 60000, limit: 100 }]),
    BullModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        connection: {
          url: config.get<string>('REDIS_URL'),
        },
      }),
    }),
    ScheduleModule.forRoot(),
    PrismaModule,
    AuthModule,
    UsersModule,
    RolesModule,
    EquiposModule,
    CategoriasModule,
    UbicacionesModule,
    ProveedoresModule,
    TicketsModule,
    MantenimientoModule,
    NotificacionesModule,
    AuditoriaModule,
    KpisModule,
    ReportesModule,
    ArchivosModule,
    SlasModule,
  ],
  providers: [
    // Rate limiting GLOBAL (anti-flood de bots). Usa la IP real tras Cloudflare.
    { provide: APP_GUARD, useClass: CloudflareThrottlerGuard },
  ],
})
export class AppModule {}
