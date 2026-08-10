import { Body, Controller, Post } from '@nestjs/common';
import {
  ApiCreatedResponse,
  ApiOperation,
  ApiTags,
  ApiTooManyRequestsResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';

import { AuthService } from './auth.service';

import { ApiErrorEntity } from '../common/dto/api-error.dto';
import { LoginDto } from './dto/login.dto';
import { LoginResponseEntity } from './entities/auth.entity';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  // Jauh lebih ketat daripada batas umum: menebak kata sandi admin
  // seharusnya tidak bisa dilakukan ratusan kali per menit.
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('login')
  @ApiOperation({
    summary: 'Masuk sebagai pengelola',
    description:
      'Menjawab 201, bukan 200 — perilaku bawaan Nest untuk POST, dibiarkan apa adanya supaya kontrak yang sudah dipakai tidak berubah. Dibatasi 5 percobaan per menit per IP. Token yang dikembalikan dipakai sebagai header Authorization: Bearer <token>.',
  })
  @ApiCreatedResponse({ type: LoginResponseEntity })
  @ApiUnauthorizedResponse({
    description: 'Email atau Password salah',
    type: ApiErrorEntity,
  })
  @ApiTooManyRequestsResponse({
    description: 'Lebih dari 5 percobaan dalam satu menit',
    type: ApiErrorEntity,
  })
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto.email, dto.password);
  }
}
