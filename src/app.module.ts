import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';

import { AuthModule } from './auth/auth.module';
import { PrismaModule } from './prisma/prisma.module';
import { HealthModule } from './modules/health/health.module';
import { ProfileModule } from './modules/profile/profile.module';
import { NewsModule } from './modules/news/news.module';
import { AgendaModule } from './modules/agenda/agenda.module';
import { AnnouncementModule } from './modules/announcement/announcement.module';
import { MonographyModule } from './modules/monography/monography.module';
import { MapsModule } from './modules/maps/maps.module';
import { HouseModule } from './modules/house/house.module';
import { GalleryModule } from './modules/gallery/gallery.module';
import { UmkmModule } from './modules/umkm/umkm.module';
import { PotentialModule } from './modules/potential/potential.module';
import { SettingsModule } from './modules/settings/settings.module';
import { KknModule } from './modules/kkn/kkn.module';
import { UploadModule } from './modules/upload/upload.module';
import { UserModule } from './modules/user/user.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    // Batas umum: 100 permintaan per menit per IP. Endpoint yang lebih
    // sensitif menurunkannya sendiri lewat @Throttle, lihat AuthController.
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 100 }]),
    PrismaModule,
    AuthModule,
    HealthModule,
    ProfileModule,
    NewsModule,
    AgendaModule,
    AnnouncementModule,
    MonographyModule,
    MapsModule,
    HouseModule,
    GalleryModule,
    UmkmModule,
    PotentialModule,
    SettingsModule,
    KknModule,
    UploadModule,
    UserModule,
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}
