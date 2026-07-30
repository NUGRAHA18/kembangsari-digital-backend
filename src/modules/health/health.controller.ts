import { Controller, Get, Version } from '@nestjs/common';

@Controller('health')
export class HealthController {
  @Get()
  @Version('1')
  check() {
    return {
      success: true,
      message: 'Kembangsari Digital Backend is running',
      timestamp: new Date(),
    };
  }
}
