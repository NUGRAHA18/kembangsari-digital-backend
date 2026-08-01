import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

import { AuthModule } from './auth/auth.module';
import { PrismaModule } from './prisma/prisma.module';
import { HealthModule } from './modules/health/health.module';
import { ProfileModule } from './modules/profile/profile.module';
import { NewsModule } from './modules/news/news.module';
import { AgendaModule } from './modules/agenda/agenda.module';
import { AnnouncementModule } from './modules/announcement/announcement.module';
import { MonographyModule } from './modules/monography/monography.module';
import { MapsModule } from './modules/maps/maps.module';
import { GalleryModule } from './modules/gallery/gallery.module';
import { UmkmModule } from './modules/umkm/umkm.module';
import { PotentialModule } from './modules/potential/potential.module';
import { SettingsModule } from './modules/settings/settings.module';
import { KknModule } from './modules/kkn/kkn.module';
import { UploadModule } from './modules/upload/upload.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    PrismaModule,
    AuthModule,
    HealthModule,
    ProfileModule,
    NewsModule,
    AgendaModule,
    AnnouncementModule,
    MonographyModule,
    MapsModule,
    GalleryModule,
    UmkmModule,
    PotentialModule,
    SettingsModule,
    KknModule,
    UploadModule,
  ],
})
export class AppModule {}
