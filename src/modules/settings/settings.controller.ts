import { Controller, Get, Body, Param, Patch } from '@nestjs/common';
import {
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { AdminOnly } from '../../common/decorators/admin-only.decorator';
import { SettingsService } from './settings.service';
import { UpdateSettingDto } from './dto/update-setting.dto';
import { SettingEntity } from './entities/setting.entity';

@ApiTags('Settings')
@Controller('settings')
export class SettingsController {
  constructor(private readonly settingsService: SettingsService) {}

  @Get()
  @ApiOperation({
    summary: 'Seluruh pengaturan situs',
    description:
      'Tidak dipaginasi. Diurutkan berdasarkan key, sehingga daftarnya stabil antarmuat.',
  })
  @ApiOkResponse({ type: [SettingEntity] })
  findAll() {
    return this.settingsService.findAll();
  }

  @Get(':key')
  @ApiOperation({
    summary: 'Satu pengaturan berdasarkan key',
    description: 'Key yang belum ada dijawab 404.',
  })
  @ApiParam({ name: 'key', example: 'site_name' })
  @ApiOkResponse({ type: SettingEntity })
  findByKey(@Param('key') key: string) {
    return this.settingsService.findByKey(key);
  }

  @Patch(':key')
  @AdminOnly()
  @ApiOperation({
    summary: 'Ubah atau buat pengaturan',
    description:
      'Bersifat upsert: key yang belum ada akan dibuatkan, bukan dijawab 404. Jadi menambah key baru (misalnya tiktok) cukup lewat endpoint ini — tidak perlu seed baru dan tidak perlu POST tersendiri. Badan permintaan hanya berisi { "value": "..." }; mengirim key di dalam badan akan ditolak 400.',
  })
  @ApiParam({ name: 'key', example: 'site_name' })
  @ApiOkResponse({ type: SettingEntity })
  update(@Param('key') key: string, @Body() dto: UpdateSettingDto) {
    return this.settingsService.update(key, dto);
  }
}
