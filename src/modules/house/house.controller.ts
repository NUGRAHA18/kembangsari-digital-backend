import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';

import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { OptionalJwtAuthGuard } from '../../auth/guards/optional-jwt-auth.guard';
import { AdminOnly } from '../../common/decorators/admin-only.decorator';
import { ApiPaginatedOkResponse } from '../../common/decorators/api-paginated-response.decorator';
import { CreateFamilyDto } from './dto/create-family.dto';
import { CreateHouseDto } from './dto/create-house.dto';
import { CreateResidentDto } from './dto/create-resident.dto';
import { AdminHouseQueryDto, HouseQueryDto } from './dto/house-query.dto';
import { UpdateFamilyDto } from './dto/update-family.dto';
import { UpdateHouseDto } from './dto/update-house.dto';
import { UpdateResidentDto } from './dto/update-resident.dto';
import {
  FamilyEntity,
  HouseEntity,
  HouseSummaryEntity,
  ResidentEntity,
} from './entities/house.entity';
import { HouseService } from './house.service';

/**
 * Urutan deklarasi rute di berkas ini penting dan tidak boleh diacak:
 * `/house/active`, `/house/summary`, `/house/family`, dan `/house/resident`
 * harus berada di atas `/house/:idOrSlug`, karena kalau tidak, Express akan
 * membaca "active" sebagai slug rumah.
 */
@ApiTags('House')
@Controller('house')
export class HouseController {
  constructor(private readonly houseService: HouseService) {}

  // ==================== RUMAH ====================

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Tambah rumah warga',
    description:
      '`slug` tidak dikirim — backend membuatnya dari `label`, dan menomorinya bila sudah ada rumah ber-label sama.',
  })
  @ApiCreatedResponse({ type: HouseEntity })
  create(@Body() dto: CreateHouseDto) {
    return this.houseService.create(dto);
  }

  @Get()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Daftar rumah untuk dashboard, termasuk yang disembunyikan',
    description:
      'Menerima ?rt=, ?rw=, ?isActive=, dan ?search=. Kata kunci dicocokkan ke label, alamat, catatan, dan nama penghuni — jadi "cari rumah yang penghuninya bernama X" cukup satu permintaan.',
  })
  @ApiPaginatedOkResponse(HouseEntity)
  findAll(@Query() query: AdminHouseQueryDto) {
    return this.houseService.findAll(query);
  }

  @Get('active')
  @ApiOperation({
    summary: 'Seluruh rumah aktif untuk digambar di peta publik',
    description:
      'Array polos, sengaja tidak dipaginasi — peta butuh semua titik sekaligus. Menerima ?rt=, ?rw=, dan ?search=. Setiap rumah membawa `_count` sehingga kartunya bisa menulis "2 KK · 5 jiwa" tanpa mengunduh penghuninya.',
  })
  @ApiOkResponse({ type: [HouseEntity] })
  findActive(@Query() query: HouseQueryDto) {
    return this.houseService.findActive(query);
  }

  @Get('summary')
  @ApiOperation({
    summary: 'Ringkasan jumlah rumah, KK, dan jiwa per RT',
    description:
      'Array polos untuk halaman monografi dan legenda peta. Hanya menghitung rumah yang aktif.',
  })
  @ApiOkResponse({ type: [HouseSummaryEntity] })
  summary() {
    return this.houseService.summary();
  }

  // ==================== KK ====================

  @Post('family')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Tambah KK ke sebuah rumah',
    description:
      '`order` tidak dikirim berarti KK diletakkan di urutan terakhir rumah itu.',
  })
  @ApiCreatedResponse({ type: FamilyEntity })
  createFamily(@Body() dto: CreateFamilyDto) {
    return this.houseService.createFamily(dto);
  }

  @Patch('family/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Ubah KK' })
  @ApiOkResponse({ type: FamilyEntity })
  updateFamily(@Param('id') id: string, @Body() dto: UpdateFamilyDto) {
    return this.houseService.updateFamily(id, dto);
  }

  @Delete('family/:id')
  @AdminOnly()
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Hapus KK beserta seluruh warganya',
    description:
      'Warga di dalamnya ikut terhapus dalam satu pernyataan — periksa jumlah jiwanya lebih dulu dan peringatkan pengelola.',
  })
  @ApiNoContentResponse({ description: 'KK terhapus, tidak ada isi respons.' })
  async removeFamily(@Param('id') id: string) {
    await this.houseService.removeFamily(id);
  }

  // ==================== WARGA ====================

  @Post('resident')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Tambah warga ke sebuah KK',
    description:
      'Menyetel `relation: KEPALA_KELUARGA` melepas penanda dari kepala keluarga lama dalam satu transaksi; yang lama menjadi LAINNYA supaya terbaca sebagai "perlu dibetulkan pendata". Warga pertama sebuah KK selalu menjadi kepala keluarga.',
  })
  @ApiCreatedResponse({ type: ResidentEntity })
  createResident(@Body() dto: CreateResidentDto) {
    return this.houseService.createResident(dto);
  }

  @Patch('resident/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Ubah warga',
    description:
      'Melepas penanda kepala keluarga dari satu-satunya penghuni KK dijawab 400, bukan diterima lalu diam-diam dibatalkan.',
  })
  @ApiOkResponse({ type: ResidentEntity })
  updateResident(@Param('id') id: string, @Body() dto: UpdateResidentDto) {
    return this.houseService.updateResident(id, dto);
  }

  @Delete('resident/:id')
  @AdminOnly()
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Hapus warga',
    description:
      'Menghapus kepala keluarga mengangkat penghuni teratas berikutnya sebagai penggantinya, supaya KK tidak pernah tertinggal tanpa nama yang ditebalkan.',
  })
  @ApiNoContentResponse({
    description: 'Warga terhapus, tidak ada isi respons.',
  })
  async removeResident(@Param('id') id: string) {
    await this.houseService.removeResident(id);
  }

  // ==================== RUMAH (rute ber-parameter) ====================

  @Get(':idOrSlug')
  @UseGuards(OptionalJwtAuthGuard)
  @ApiOperation({
    summary: 'Detail satu rumah beserta KK dan warganya',
    description:
      'Menerima id maupun slug. `families[].residents[]` ikut lengkap, terurut menurut `order`. Tanpa token, rumah yang disembunyikan dijawab 404.',
  })
  @ApiOkResponse({ type: HouseEntity })
  findOne(@Param('idOrSlug') idOrSlug: string, @Req() req: any) {
    return this.houseService.findByIdOrSlug(idOrSlug, Boolean(req.user));
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Ubah rumah',
    description:
      'Mengganti `photo` ikut menghapus berkas lama dari bucket penyimpanan. `slug` tidak ikut berubah walau `label` diperbaiki — tautan yang sudah beredar tetap hidup.',
  })
  @ApiOkResponse({ type: HouseEntity })
  update(@Param('id') id: string, @Body() dto: UpdateHouseDto) {
    return this.houseService.update(id, dto);
  }

  @Delete(':id')
  @AdminOnly()
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Hapus rumah beserta seluruh KK dan warganya',
    description:
      'Berantai ke `families` dan `residents`. Fotonya ikut dibuang dari bucket penyimpanan.',
  })
  @ApiNoContentResponse({
    description: 'Rumah terhapus, tidak ada isi respons.',
  })
  async remove(@Param('id') id: string) {
    await this.houseService.remove(id);
  }
}
