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
import { MapsService } from './maps.service';
import { AdminMarkerQueryDto } from './dto/marker-query.dto';
import { CreateMapCategoryDto } from './dto/create-map-category.dto';
import { UpdateMapCategoryDto } from './dto/update-map-category.dto';
import { CreateMarkerDto } from './dto/create-marker.dto';
import { UpdateMarkerDto } from './dto/update-marker.dto';
import {
  MapCategoryEntity,
  MapIconGroupEntity,
  MapMarkerEntity,
} from './entities/maps.entity';

@ApiTags('Maps')
@Controller('maps')
export class MapsController {
  constructor(private readonly mapsService: MapsService) {}

  // ==================== IKON ====================

  @Get('icon')
  @ApiOperation({
    summary: 'Katalog ikon yang boleh dipakai kategori dan titik peta',
    description:
      'Array kelompok ikon, siap dipakai sebagai pemilih ikon bersekat di dashboard. `name` adalah nilai yang dikirim balik pada field `icon`; nama di luar katalog ini dijawab 400. Isinya statis — boleh di-cache frontend selama satu sesi.',
  })
  @ApiOkResponse({ type: [MapIconGroupEntity] })
  findAllIcons() {
    return this.mapsService.findAllIcons();
  }

  // ==================== CATEGORY ====================

  @Post('category')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Buat kategori peta' })
  @ApiCreatedResponse({ type: MapCategoryEntity })
  createCategory(@Body() dto: CreateMapCategoryDto) {
    return this.mapsService.createCategory(dto);
  }

  @Get('category')
  @ApiOperation({
    summary: 'Seluruh kategori peta beserta jumlah markernya',
    description:
      'Tidak dipaginasi. `_count.markers` bisa dipakai untuk mematikan tombol hapus sebelum ditekan, sama seperti kategori berita.',
  })
  @ApiOkResponse({ type: [MapCategoryEntity] })
  findAllCategories() {
    return this.mapsService.findAllCategories();
  }

  @Get('category/:id')
  @ApiOperation({ summary: 'Detail kategori peta' })
  @ApiOkResponse({ type: MapCategoryEntity })
  findCategoryById(@Param('id') id: string) {
    return this.mapsService.findCategoryById(id);
  }

  @Patch('category/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Ubah kategori peta' })
  @ApiOkResponse({ type: MapCategoryEntity })
  updateCategory(@Param('id') id: string, @Body() dto: UpdateMapCategoryDto) {
    return this.mapsService.updateCategory(id, dto);
  }

  @Delete('category/:id')
  @AdminOnly()
  @ApiOperation({
    summary: 'Hapus kategori peta beserta seluruh markernya',
    description:
      'Marker di dalamnya ikut terhapus — periksa `_count.markers` lebih dulu dan peringatkan pengelola. Foto marker ikut dibuang dari bucket penyimpanan. Mengembalikan kategori yang dihapus.',
  })
  @ApiOkResponse({ type: MapCategoryEntity })
  removeCategory(@Param('id') id: string) {
    return this.mapsService.removeCategory(id);
  }

  // ==================== MARKER ====================

  @Post('marker')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Buat marker peta' })
  @ApiCreatedResponse({ type: MapMarkerEntity })
  createMarker(@Body() dto: CreateMarkerDto) {
    return this.mapsService.createMarker(dto);
  }

  @Get('marker')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Daftar marker untuk dashboard, termasuk yang nonaktif',
    description:
      'Menerima ?categoryId= dan ?isActive=, sehingga daftar peta di dashboard bisa disaring per kategori tanpa kehilangan marker yang sedang disiapkan.',
  })
  @ApiPaginatedOkResponse(MapMarkerEntity)
  findAllMarkers(@Query() query: AdminMarkerQueryDto) {
    return this.mapsService.findAllMarkers(query);
  }

  @Get('marker/active')
  @ApiOperation({
    summary: 'Seluruh marker aktif untuk digambar di peta publik',
    description:
      'Sengaja tidak dipaginasi — peta butuh semua pin sekaligus. Setiap titik sudah membawa deskripsi, alamat, telepon, foto, ikon, dan kategorinya, jadi panel detail bisa dibuka di dalam jendela peta begitu pin diklik tanpa permintaan susulan. Ikon yang digambar: `icon` titik, jatuh ke `category.icon`, lalu ke `place` bila keduanya kosong.',
  })
  @ApiOkResponse({ type: [MapMarkerEntity] })
  findActiveMarkers() {
    return this.mapsService.findActiveMarkers();
  }

  @Get('marker/category/:categoryId')
  @UseGuards(OptionalJwtAuthGuard)
  @ApiOperation({
    summary: 'Marker satu kategori',
    description:
      'Tanpa token hanya marker aktif; dengan token seluruhnya. Untuk dashboard, GET /maps/marker?categoryId= lebih dianjurkan karena saringannya bisa digabung dengan ?isActive=.',
  })
  @ApiPaginatedOkResponse(MapMarkerEntity)
  findMarkersByCategory(
    @Param('categoryId') categoryId: string,
    @Query() query: PaginationQueryDto,
    @Req() req: any,
  ) {
    return this.mapsService.findMarkersByCategory(
      categoryId,
      query,
      Boolean(req.user),
    );
  }

  @Get('marker/:id')
  @UseGuards(OptionalJwtAuthGuard)
  @ApiOperation({
    summary: 'Detail marker',
    description: 'Tanpa token, marker nonaktif dijawab 404.',
  })
  @ApiOkResponse({ type: MapMarkerEntity })
  findMarkerById(@Param('id') id: string, @Req() req: any) {
    return this.mapsService.findMarkerById(id, Boolean(req.user));
  }

  @Patch('marker/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Ubah marker',
    description:
      'Mengganti image ikut menghapus berkas lama dari bucket penyimpanan.',
  })
  @ApiOkResponse({ type: MapMarkerEntity })
  updateMarker(@Param('id') id: string, @Body() dto: UpdateMarkerDto) {
    return this.mapsService.updateMarker(id, dto);
  }

  @Delete('marker/:id')
  @AdminOnly()
  @ApiOperation({
    summary: 'Hapus marker',
    description: 'Fotonya ikut dibuang dari bucket penyimpanan.',
  })
  @ApiOkResponse({ type: MapMarkerEntity })
  removeMarker(@Param('id') id: string) {
    return this.mapsService.removeMarker(id);
  }
}
