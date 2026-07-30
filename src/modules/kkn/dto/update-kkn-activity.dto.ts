import { PartialType } from '@nestjs/swagger';
import { CreateKknActivityDto } from './create-kkn-activity.dto';

export class UpdateKknActivityDto extends PartialType(CreateKknActivityDto) {}
