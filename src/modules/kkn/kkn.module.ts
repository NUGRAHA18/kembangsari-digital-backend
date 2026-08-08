import { Module } from '@nestjs/common';
import { UploadModule } from '../upload/upload.module';
import { KknController } from './kkn.controller';
import { KknService } from './kkn.service';

@Module({
  imports: [UploadModule],
  controllers: [KknController],
  providers: [KknService],
  exports: [KknService],
})
export class KknModule {}
