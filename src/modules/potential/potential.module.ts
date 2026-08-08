import { Module } from '@nestjs/common';
import { UploadModule } from '../upload/upload.module';
import { PotentialController } from './potential.controller';
import { PotentialService } from './potential.service';

@Module({
  imports: [UploadModule],
  controllers: [PotentialController],
  providers: [PotentialService],
  exports: [PotentialService],
})
export class PotentialModule {}
