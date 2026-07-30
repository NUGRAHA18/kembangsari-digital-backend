import { PartialType } from '@nestjs/swagger';
import { CreatePotentialDto } from './create-potential.dto';

export class UpdatePotentialDto extends PartialType(CreatePotentialDto) {}
