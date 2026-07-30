import { Module } from '@nestjs/common';
import { MonographyController } from './monography.controller';
import { MonographyService } from './monography.service';

@Module({
  controllers: [MonographyController],
  providers: [MonographyService],
  exports: [MonographyService],
})
export class MonographyModule {}
