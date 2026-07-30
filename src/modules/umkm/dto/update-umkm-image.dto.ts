import { PartialType } from '@nestjs/swagger';
import { CreateUmkmImageDto } from './create-umkm-image.dto';

export class UpdateUmkmImageDto extends PartialType(CreateUmkmImageDto) {}
