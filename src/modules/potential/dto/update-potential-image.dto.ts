import { PartialType } from '@nestjs/swagger';
import { CreatePotentialImageDto } from './create-potential-image.dto';

export class UpdatePotentialImageDto extends PartialType(
  CreatePotentialImageDto,
) {}
