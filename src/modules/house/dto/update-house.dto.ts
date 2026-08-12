import { PartialType } from '@nestjs/swagger';
import { CreateHouseDto } from './create-house.dto';

/**
 * `label` yang berubah TIDAK ikut mengubah slug. Tautan rumah dibagikan
 * lewat WhatsApp, dan membetulkan salah ketik pada judul seharusnya tidak
 * mematikan tautan yang sudah beredar.
 */
export class UpdateHouseDto extends PartialType(CreateHouseDto) {}
