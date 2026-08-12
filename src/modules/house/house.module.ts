import { Module } from '@nestjs/common';

import { UploadModule } from '../upload/upload.module';
import { HouseController } from './house.controller';
import { HouseService } from './house.service';

@Module({
  imports: [UploadModule],
  controllers: [HouseController],
  providers: [HouseService],
  exports: [HouseService],
})
export class HouseModule {}
