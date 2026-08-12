import { OmitType, PartialType } from '@nestjs/swagger';
import { CreateResidentDto } from './create-resident.dto';

/**
 * `familyId` sengaja dibuang, sama alasannya dengan `houseId` pada
 * UpdateFamilyDto: memindahkan warga antar-KK lewat PATCH mengubah jumlah
 * jiwa dua KK sekaligus tanpa terlihat.
 */
export class UpdateResidentDto extends PartialType(
  OmitType(CreateResidentDto, ['familyId'] as const),
) {}
