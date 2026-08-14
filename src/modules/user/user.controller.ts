import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import type { Request } from 'express';

import { AdminOnly } from '../../common/decorators/admin-only.decorator';
import { ApiPaginatedOkResponse } from '../../common/decorators/api-paginated-response.decorator';
import { ApiErrorEntity } from '../../common/dto/api-error.dto';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { UserQueryDto } from './dto/user-query.dto';
import { UserEntity } from './entities/user.entity';
import { Actor, UserService } from './user.service';

/**
 * Pengelolaan pengelola portal, seluruhnya khusus ADMIN.
 *
 * Sebelum ini, menambah pengelola hanya bisa lewat skrip `npm run user:set`
 * dari mesin yang punya DATABASE_URL production — artinya setiap permintaan
 * akun baru harus lewat tim backend. Modul ini memindahkan pekerjaan itu ke
 * dashboard.
 *
 * Yang tidak ikut dipindahkan, dan memang disengaja: tidak ada endpoint
 * pendaftaran mandiri. Akun tetap hanya bisa dibuat oleh ADMIN yang sudah
 * ada, karena email yang terdaftar di sinilah satu-satunya yang menentukan
 * siapa yang boleh masuk lewat "Masuk dengan Google".
 */
@ApiTags('User')
@Controller('user')
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Post()
  @AdminOnly()
  @ApiOperation({
    summary: 'Tambah pengelola baru',
    description:
      'Email disimpan huruf kecil semua. `password` boleh dikosongkan — akun tanpa kata sandi hanya bisa masuk lewat akun Google dengan alamat yang sama.',
  })
  @ApiCreatedResponse({ type: UserEntity })
  @ApiConflictResponse({
    description: 'Email sudah dipakai pengelola lain',
    type: ApiErrorEntity,
  })
  create(@Body() dto: CreateUserDto) {
    return this.userService.create(dto);
  }

  @Get()
  @AdminOnly()
  @ApiOperation({
    summary: 'Daftar pengelola',
    description:
      'Diurutkan ADMIN lebih dulu, lalu dari yang paling lama bergabung.',
  })
  @ApiPaginatedOkResponse(UserEntity)
  findAll(@Query() query: UserQueryDto) {
    return this.userService.findAll(query);
  }

  @Get(':id')
  @AdminOnly()
  @ApiOperation({ summary: 'Detail satu pengelola' })
  @ApiOkResponse({ type: UserEntity })
  @ApiNotFoundResponse({ type: ApiErrorEntity })
  findById(@Param('id') id: string) {
    return this.userService.findById(id);
  }

  @Patch(':id')
  @AdminOnly()
  @ApiOperation({
    summary: 'Ubah nama, peran, atau kata sandi pengelola',
    description:
      'Email tidak bisa diubah. Peran sendiri juga tidak — lihat 400 di bawah.',
  })
  @ApiOkResponse({ type: UserEntity })
  @ApiBadRequestResponse({
    description:
      'Mengubah peran sendiri, atau menurunkan peran ADMIN terakhir yang tersisa.',
    type: ApiErrorEntity,
  })
  @ApiNotFoundResponse({ type: ApiErrorEntity })
  update(
    @Param('id') id: string,
    @Body() dto: UpdateUserDto,
    @Req() req: Request,
  ) {
    return this.userService.update(id, dto, req.user as Actor);
  }

  @Delete(':id')
  @AdminOnly()
  @ApiOperation({ summary: 'Hapus pengelola' })
  @ApiOkResponse({ type: UserEntity })
  @ApiBadRequestResponse({
    description:
      'Menghapus akun sendiri, menghapus ADMIN terakhir, atau menghapus pengelola yang masih tercatat sebagai penulis berita.',
    type: ApiErrorEntity,
  })
  @ApiNotFoundResponse({ type: ApiErrorEntity })
  remove(@Param('id') id: string, @Req() req: Request) {
    return this.userService.remove(id, req.user as Actor);
  }
}
