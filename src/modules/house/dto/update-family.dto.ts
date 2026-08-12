import { OmitType, PartialType } from '@nestjs/swagger';
import { CreateFamilyDto } from './create-family.dto';

/**
 * `houseId` sengaja dibuang: memindahkan satu KK ke rumah lain lewat PATCH
 * akan membuat `_count` kedua rumah berubah diam-diam. Kalau memang perlu,
 * hapus lalu buat ulang — dan itu terlihat jelas di dashboard.
 */
export class UpdateFamilyDto extends PartialType(
  OmitType(CreateFamilyDto, ['houseId'] as const),
) {}
