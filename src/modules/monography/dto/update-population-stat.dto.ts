import { PartialType } from '@nestjs/swagger';
import { CreatePopulationStatDto } from './create-population-stat.dto';

export class UpdatePopulationStatDto extends PartialType(
  CreatePopulationStatDto,
) {}
