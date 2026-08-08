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
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { AdminOnly } from '../../common/decorators/admin-only.decorator';
import { ApiPaginatedOkResponse } from '../../common/decorators/api-paginated-response.decorator';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { GalleryService } from './gallery.service';
import { CreateAlbumDto } from './dto/create-album.dto';
import { UpdateAlbumDto } from './dto/update-album.dto';
import { CreateItemDto } from './dto/create-item.dto';
import { UpdateItemDto } from './dto/update-item.dto';
import {
  GalleryAlbumDetailEntity,
  GalleryAlbumEntity,
  GalleryItemEntity,
} from './entities/gallery.entity';

@ApiTags('Gallery')
@Controller('gallery')
export class GalleryController {
  constructor(private readonly galleryService: GalleryService) {}

  // ==================== ALBUM ====================

  @Post('album')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Buat album galeri' })
  @ApiCreatedResponse({ type: GalleryAlbumEntity })
  createAlbum(@Body() dto: CreateAlbumDto) {
    return this.galleryService.createAlbum(dto);
  }

  @Get('album')
  @ApiOperation({
    summary: 'Daftar album beserta jumlah itemnya',
    description:
      '`_count.items` bisa dipakai untuk memperingatkan pengelola sebelum menghapus album.',
  })
  @ApiPaginatedOkResponse(GalleryAlbumEntity)
  findAllAlbums(@Query() query: PaginationQueryDto) {
    return this.galleryService.findAllAlbums(query);
  }

  @Get('album/:slug')
  @ApiOperation({ summary: 'Detail album beserta seluruh itemnya' })
  @ApiOkResponse({ type: GalleryAlbumDetailEntity })
  findAlbumBySlug(@Param('slug') slug: string) {
    return this.galleryService.findAlbumBySlug(slug);
  }

  @Patch('album/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Ubah album',
    description:
      'Mengganti thumbnail ikut menghapus berkas lama dari bucket penyimpanan.',
  })
  @ApiOkResponse({ type: GalleryAlbumEntity })
  updateAlbum(@Param('id') id: string, @Body() dto: UpdateAlbumDto) {
    return this.galleryService.updateAlbum(id, dto);
  }

  @Delete('album/:id')
  @AdminOnly()
  @ApiOperation({
    summary: 'Hapus album beserta seluruh itemnya',
    description:
      'Item di dalamnya ikut terhapus — periksa `_count.items` lebih dulu. Berkas foto ikut dibuang dari bucket penyimpanan; item bertipe VIDEO yang berisi tautan luar dilewati. Mengembalikan album yang dihapus.',
  })
  @ApiOkResponse({ type: GalleryAlbumEntity })
  removeAlbum(@Param('id') id: string) {
    return this.galleryService.removeAlbum(id);
  }

  // ==================== ITEM ====================

  @Post('item')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Tambah item ke sebuah album' })
  @ApiCreatedResponse({ type: GalleryItemEntity })
  createItem(@Body() dto: CreateItemDto) {
    return this.galleryService.createItem(dto);
  }

  @Get('item/featured')
  @ApiOperation({ summary: 'Item sorotan untuk halaman depan' })
  @ApiPaginatedOkResponse(GalleryItemEntity)
  findFeaturedItems(@Query() query: PaginationQueryDto) {
    return this.galleryService.findFeaturedItems(query);
  }

  @Get('item/album/:albumId')
  @ApiOperation({ summary: 'Item milik satu album, dipaginasi' })
  @ApiPaginatedOkResponse(GalleryItemEntity)
  findItemsByAlbum(
    @Param('albumId') albumId: string,
    @Query() query: PaginationQueryDto,
  ) {
    return this.galleryService.findItemsByAlbum(albumId, query);
  }

  @Get('item/:id')
  @ApiOperation({ summary: 'Detail satu item galeri' })
  @ApiOkResponse({ type: GalleryItemEntity })
  findItemById(@Param('id') id: string) {
    return this.galleryService.findItemById(id);
  }

  @Patch('item/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Ubah item galeri',
    description:
      'Mengganti url ikut menghapus berkas lama dari bucket penyimpanan.',
  })
  @ApiOkResponse({ type: GalleryItemEntity })
  updateItem(@Param('id') id: string, @Body() dto: UpdateItemDto) {
    return this.galleryService.updateItem(id, dto);
  }

  @Delete('item/:id')
  @AdminOnly()
  @ApiOperation({
    summary: 'Hapus item galeri',
    description: 'Berkasnya ikut dibuang dari bucket penyimpanan.',
  })
  @ApiOkResponse({ type: GalleryItemEntity })
  removeItem(@Param('id') id: string) {
    return this.galleryService.removeItem(id);
  }
}
