import { PartialType } from '@nestjs/swagger';
import { CreateKknProgramDto } from './create-kkn-program.dto';

export class UpdateKknProgramDto extends PartialType(CreateKknProgramDto) {}
