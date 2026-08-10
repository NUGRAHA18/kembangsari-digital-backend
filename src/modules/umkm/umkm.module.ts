import { Module } from '@nestjs/common';
import { UploadModule } from '../upload/upload.module';
import { UmkmController } from './umkm.controller';
import { UmkmService } from './umkm.service';

@Module({
  imports: [UploadModule],
  controllers: [UmkmController],
  providers: [UmkmService],
  exports: [UmkmService],
})
export class UmkmModule {}
