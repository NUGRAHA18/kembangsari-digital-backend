import { PartialType } from '@nestjs/swagger';
import { CreateMapCategoryDto } from './create-map-category.dto';

export class UpdateMapCategoryDto extends PartialType(CreateMapCategoryDto) {}
