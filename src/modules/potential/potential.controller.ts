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
import { PotentialService } from './potential.service';
import {
  AdminPotentialQueryDto,
  PotentialQueryDto,
} from './dto/potential-query.dto';
import { CreatePotentialDto } from './dto/create-potential.dto';
import { UpdatePotentialDto } from './dto/update-potential.dto';
import { CreatePotentialImageDto } from './dto/create-potential-image.dto';
import { UpdatePotentialImageDto } from './dto/update-potential-image.dto';
import {
  PotentialEntity,
  PotentialImageEntity,
} from './entities/potential.entity';

@ApiTags('Potential')
@Controller('potential')
export class PotentialController {
  constructor(private readonly potentialService: PotentialService) {}

  // ==================== POTENTIAL ====================

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Buat potensi baru' })
  @ApiCreatedResponse({ type: PotentialEntity })
  create(@Body() dto: CreatePotentialDto) {
    return this.potentialService.create(dto);
  }

  @Get()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Daftar potensi untuk dashboard, termasuk yang disembunyikan',
    description:
      'Pakai ?isActive=false untuk menghitung berapa potensi yang disembunyikan tanpa mengunduh seluruhnya.',
  })
  @ApiPaginatedOkResponse(PotentialEntity)
  findAll(@Query() query: AdminPotentialQueryDto) {
    return this.potentialService.findAll(query);
  }

  @Get('active')
  @ApiOperation({
    summary: 'Daftar potensi aktif untuk halaman publik',
    description: 'Setiap baris menyertakan gambar utamanya saja pada `images`.',
  })
  @ApiPaginatedOkResponse(PotentialEntity)
  findActive(@Query() query: PotentialQueryDto) {
    return this.potentialService.findActive(query);
  }

  @Get(':slug')
  @UseGuards(OptionalJwtAuthGuard)
  @ApiOperation({
    summary: 'Detail potensi berdasarkan slug',
    description:
      'Tanpa token, potensi yang disembunyikan dijawab 404. Menyertakan seluruh gambar.',
  })
  @ApiOkResponse({ type: PotentialEntity })
  findBySlug(@Param('slug') slug: string, @Req() req: any) {
    return this.potentialService.findBySlug(slug, Boolean(req.user));
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Ubah potensi',
    description:
      'Mengganti thumbnail ikut menghapus berkas lama dari bucket penyimpanan.',
  })
  @ApiOkResponse({ type: PotentialEntity })
  update(@Param('id') id: string, @Body() dto: UpdatePotentialDto) {
    return this.potentialService.update(id, dto);
  }

  @Delete(':id')
  @AdminOnly()
  @ApiOperation({
    summary: 'Hapus potensi beserta seluruh gambarnya',
    description:
      'Baris gambar ikut terhapus, dan berkasnya ikut dibuang dari bucket penyimpanan. Mengembalikan potensi yang dihapus.',
  })
  @ApiOkResponse({ type: PotentialEntity })
  remove(@Param('id') id: string) {
    return this.potentialService.remove(id);
  }

  // ==================== IMAGE ====================

  @Post('image')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Tambah gambar potensi',
    description:
      'Gambar pertama sebuah potensi otomatis menjadi utama. Mengirim isPrimary: true melepas penanda gambar lain dalam satu transaksi.',
  })
  @ApiCreatedResponse({ type: PotentialImageEntity })
  createImage(@Body() dto: CreatePotentialImageDto) {
    return this.potentialService.createImage(dto);
  }

  @Get('image/potential/:potentialId')
  @ApiOperation({ summary: 'Seluruh gambar milik satu potensi' })
  @ApiOkResponse({ type: [PotentialImageEntity] })
  findImagesByPotential(@Param('potentialId') potentialId: string) {
    return this.potentialService.findImagesByPotential(potentialId);
  }

  @Get('image/:id')
  @ApiOperation({ summary: 'Detail satu gambar potensi' })
  @ApiOkResponse({ type: PotentialImageEntity })
  findImageById(@Param('id') id: string) {
    return this.potentialService.findImageById(id);
  }

  @Patch('image/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Ubah gambar potensi',
    description:
      'isPrimary: true melepas penanda gambar lain dalam satu transaksi. isPrimary: false mengangkat gambar teratas berikutnya sebagai gantinya; bila ini satu-satunya gambar, permintaan ditolak 400. Mengganti url ikut menghapus berkas lama dari bucket penyimpanan.',
  })
  @ApiOkResponse({ type: PotentialImageEntity })
  updateImage(@Param('id') id: string, @Body() dto: UpdatePotentialImageDto) {
    return this.potentialService.updateImage(id, dto);
  }

  @Delete('image/:id')
  @AdminOnly()
  @ApiOperation({
    summary: 'Hapus gambar potensi',
    description:
      'Menghapus gambar utama otomatis mengangkat gambar teratas berikutnya. Berkasnya ikut dibuang dari bucket penyimpanan.',
  })
  @ApiOkResponse({ type: PotentialImageEntity })
  removeImage(@Param('id') id: string) {
    return this.potentialService.removeImage(id);
  }
}
