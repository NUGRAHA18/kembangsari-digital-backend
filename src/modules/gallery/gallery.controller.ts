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
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { GalleryService } from './gallery.service';
import { CreateAlbumDto } from './dto/create-album.dto';
import { UpdateAlbumDto } from './dto/update-album.dto';
import { CreateItemDto } from './dto/create-item.dto';
import { UpdateItemDto } from './dto/update-item.dto';

@ApiTags('Gallery')
@Controller('gallery')
export class GalleryController {
  constructor(private readonly galleryService: GalleryService) {}

  // ==================== ALBUM ====================

  @Post('album')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  createAlbum(@Body() dto: CreateAlbumDto) {
    return this.galleryService.createAlbum(dto);
  }

  @Get('album')
  findAllAlbums(@Query() query: PaginationQueryDto) {
    return this.galleryService.findAllAlbums(query);
  }

  @Get('album/:slug')
  findAlbumBySlug(@Param('slug') slug: string) {
    return this.galleryService.findAlbumBySlug(slug);
  }

  @Patch('album/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  updateAlbum(@Param('id') id: string, @Body() dto: UpdateAlbumDto) {
    return this.galleryService.updateAlbum(id, dto);
  }

  @Delete('album/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  removeAlbum(@Param('id') id: string) {
    return this.galleryService.removeAlbum(id);
  }

  // ==================== ITEM ====================

  @Post('item')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  createItem(@Body() dto: CreateItemDto) {
    return this.galleryService.createItem(dto);
  }

  @Get('item/featured')
  findFeaturedItems(@Query() query: PaginationQueryDto) {
    return this.galleryService.findFeaturedItems(query);
  }

  @Get('item/album/:albumId')
  findItemsByAlbum(
    @Param('albumId') albumId: string,
    @Query() query: PaginationQueryDto,
  ) {
    return this.galleryService.findItemsByAlbum(albumId, query);
  }

  @Get('item/:id')
  findItemById(@Param('id') id: string) {
    return this.galleryService.findItemById(id);
  }

  @Patch('item/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  updateItem(@Param('id') id: string, @Body() dto: UpdateItemDto) {
    return this.galleryService.updateItem(id, dto);
  }

  @Delete('item/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  removeItem(@Param('id') id: string) {
    return this.galleryService.removeItem(id);
  }
}
