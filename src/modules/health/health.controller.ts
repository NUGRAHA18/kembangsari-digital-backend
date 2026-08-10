import { Controller, Get, Version } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import { HealthEntity } from './entities/health.entity';

@ApiTags('Health')
@Controller('health')
export class HealthController {
  @Get()
  @Version('1')
  @ApiOperation({
    summary: 'Periksa apakah API hidup',
    description:
      'Tidak menyentuh database — menjawab 200 selama prosesnya berjalan.',
  })
  @ApiOkResponse({ type: HealthEntity })
  check() {
    return {
      success: true,
      message: 'Kembangsari Digital Backend is running',
      timestamp: new Date(),
    };
  }
}
