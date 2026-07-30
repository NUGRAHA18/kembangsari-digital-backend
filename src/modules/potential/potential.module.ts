import { Module } from '@nestjs/common';
import { PotentialController } from './potential.controller';
import { PotentialService } from './potential.service';

@Module({
  controllers: [PotentialController],
  providers: [PotentialService],
  exports: [PotentialService],
})
export class PotentialModule {}
