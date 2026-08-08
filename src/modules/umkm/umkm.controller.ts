import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Patch,
  Delete,
  UseGuards,
  Query,
  Req,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { OptionalJwtAuthGuard } from '../../auth/guards/optional-jwt-auth.guard';
import { AdminOnly } from '../../common/decorators/admin-only.decorator';
import { ApiPaginatedOkResponse } from '../../common/decorators/api-paginated-response.decorator';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { UmkmService } from './umkm.service';
import { AdminUmkmQueryDto } from './dto/umkm-query.dto';
import { CreateUmkmDto } from './dto/create-umkm.dto';
import { UpdateUmkmDto } from './dto/update-umkm.dto';
import { CreateUmkmImageDto } from './dto/create-umkm-image.dto';
import { UpdateUmkmImageDto } from './dto/update-umkm-image.dto';
import { UmkmEntity, UmkmImageEntity } from './entities/umkm.entity';

@ApiTags('UMKM')
@Controller('umkm')
export class UmkmController {
  constructor(private readonly umkmService: UmkmService) {}

  // ==================== UMKM ====================

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Buat UMKM baru' })
  @ApiCreatedResponse({ type: UmkmEntity })
  create(@Body() dto: CreateUmkmDto) {
    return this.umkmService.create(dto);
  }

  @Get()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Daftar UMKM untuk dashboard, termasuk yang disembunyikan',
    description:
      'Pakai ?isActive=false untuk menghitung berapa UMKM yang disembunyikan tanpa mengunduh seluruhnya — cukup baca meta.total.',
  })
  @ApiPaginatedOkResponse(UmkmEntity)
  findAll(@Query() query: AdminUmkmQueryDto) {
    return this.umkmService.findAll(query);
  }

  @Get('active')
  @ApiOperation({
    summary: 'Daftar UMKM aktif untuk halaman publik',
    description: 'Setiap baris menyertakan gambar utamanya saja pada `images`.',
  })
  @ApiPaginatedOkResponse(UmkmEntity)
  findActive(@Query() query: PaginationQueryDto) {
    return this.umkmService.findActive(query);
  }

  @Get(':slug')
  @UseGuards(OptionalJwtAuthGuard)
  @ApiOperation({
    summary: 'Detail UMKM berdasarkan slug',
    description:
      'Tanpa token, UMKM yang disembunyikan dijawab 404. Menyertakan seluruh gambar.',
  })
  @ApiOkResponse({ type: UmkmEntity })
  findBySlug(@Param('slug') slug: string, @Req() req: any) {
    return this.umkmService.findBySlug(slug, Boolean(req.user));
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Ubah UMKM' })
  @ApiOkResponse({ type: UmkmEntity })
  update(@Param('id') id: string, @Body() dto: UpdateUmkmDto) {
    return this.umkmService.update(id, dto);
  }

  @Delete(':id')
  @AdminOnly()
  @ApiOperation({
    summary: 'Hapus UMKM beserta seluruh gambarnya',
    description:
      'Baris gambar ikut terhapus, dan berkasnya ikut dibuang dari bucket penyimpanan. Mengembalikan UMKM yang dihapus.',
  })
  @ApiOkResponse({ type: UmkmEntity })
  remove(@Param('id') id: string) {
    return this.umkmService.remove(id);
  }

  // ==================== IMAGE ====================

  @Post('image')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Tambah gambar UMKM',
    description:
      'Gambar pertama sebuah UMKM otomatis menjadi utama. Mengirim isPrimary: true melepas penanda gambar lain dalam satu transaksi.',
  })
  @ApiCreatedResponse({ type: UmkmImageEntity })
  createImage(@Body() dto: CreateUmkmImageDto) {
    return this.umkmService.createImage(dto);
  }

  @Get('image/umkm/:umkmId')
  @ApiOperation({ summary: 'Seluruh gambar milik satu UMKM' })
  @ApiOkResponse({ type: [UmkmImageEntity] })
  findImagesByUmkm(@Param('umkmId') umkmId: string) {
    return this.umkmService.findImagesByUmkm(umkmId);
  }

  @Get('image/:id')
  @ApiOperation({ summary: 'Detail satu gambar UMKM' })
  @ApiOkResponse({ type: UmkmImageEntity })
  findImageById(@Param('id') id: string) {
    return this.umkmService.findImageById(id);
  }

  @Patch('image/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Ubah gambar UMKM',
    description:
      'isPrimary: true melepas penanda gambar lain dalam satu transaksi. isPrimary: false mengangkat gambar teratas berikutnya sebagai gantinya; bila ini satu-satunya gambar, permintaan ditolak 400 karena UMKM tidak boleh punya gambar tanpa gambar utama. Mengganti url ikut menghapus berkas lama dari bucket penyimpanan.',
  })
  @ApiOkResponse({ type: UmkmImageEntity })
  updateImage(@Param('id') id: string, @Body() dto: UpdateUmkmImageDto) {
    return this.umkmService.updateImage(id, dto);
  }

  @Delete('image/:id')
  @AdminOnly()
  @ApiOperation({
    summary: 'Hapus gambar UMKM',
    description:
      'Menghapus gambar utama otomatis mengangkat gambar teratas berikutnya. Berkasnya ikut dibuang dari bucket penyimpanan.',
  })
  @ApiOkResponse({ type: UmkmImageEntity })
  removeImage(@Param('id') id: string) {
    return this.umkmService.removeImage(id);
  }
}
