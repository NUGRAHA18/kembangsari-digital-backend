import { Module } from '@nestjs/common';
import { KknController } from './kkn.controller';
import { KknService } from './kkn.service';

@Module({
  controllers: [KknController],
  providers: [KknService],
  exports: [KknService],
})
export class KknModule {}
