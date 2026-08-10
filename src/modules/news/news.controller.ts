import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Patch,
  Delete,
  UseGuards,
  Req,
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
import { OptionalJwtAuthGuard } from '../../auth/guards/optional-jwt-auth.guard';
import { AdminOnly } from '../../common/decorators/admin-only.decorator';
import { ApiPaginatedOkResponse } from '../../common/decorators/api-paginated-response.decorator';
import { NewsService } from './news.service';
import { AdminNewsQueryDto, NewsQueryDto } from './dto/news-query.dto';
import { CreateNewsDto } from './dto/create-news.dto';
import { UpdateNewsDto } from './dto/update-news.dto';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
import { CategoryEntity, NewsEntity } from './entities/news.entity';

@ApiTags('News')
@Controller('news')
export class NewsController {
  constructor(private readonly newsService: NewsService) {}

  // ==================== NEWS ====================

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Buat berita baru' })
  @ApiCreatedResponse({ type: NewsEntity })
  createNews(@Body() dto: CreateNewsDto, @Req() req: any) {
    return this.newsService.createNews(dto, req.user.id);
  }

  @Get()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Daftar berita untuk dashboard, termasuk draf',
    description:
      'Pakai ?published=false untuk menghitung berapa berita yang masih draf tanpa mengunduh seluruhnya — cukup baca meta.total.',
  })
  @ApiPaginatedOkResponse(NewsEntity)
  findAllNews(@Query() query: AdminNewsQueryDto) {
    return this.newsService.findAllNews(query);
  }

  // Harus dideklarasikan sebelum @Get(':slug'), kalau tidak "published"
  // akan tertangkap sebagai slug berita.
  @Get('published')
  @ApiOperation({ summary: 'Daftar berita terbit untuk halaman publik' })
  @ApiPaginatedOkResponse(NewsEntity)
  findAllPublished(@Query() query: NewsQueryDto) {
    return this.newsService.findAllPublished(query);
  }

  @Get(':slug')
  @UseGuards(OptionalJwtAuthGuard)
  @ApiOperation({
    summary: 'Detail berita berdasarkan slug',
    description:
      'Tanpa token, berita draf dijawab 404 supaya keberadaannya tidak bocor lewat tebakan slug.',
  })
  @ApiOkResponse({ type: NewsEntity })
  findNewsBySlug(@Param('slug') slug: string, @Req() req: any) {
    return this.newsService.findNewsBySlug(slug, Boolean(req.user));
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Ubah berita',
    description:
      'Mengganti thumbnail ikut menghapus berkas lama dari bucket penyimpanan.',
  })
  @ApiOkResponse({ type: NewsEntity })
  updateNews(@Param('id') id: string, @Body() dto: UpdateNewsDto) {
    return this.newsService.updateNews(id, dto);
  }

  @Delete(':id')
  @AdminOnly()
  @ApiOperation({
    summary: 'Hapus berita',
    description: 'Thumbnail-nya ikut dihapus dari bucket penyimpanan.',
  })
  @ApiOkResponse({ type: NewsEntity })
  removeNews(@Param('id') id: string) {
    return this.newsService.removeNews(id);
  }

  // ==================== CATEGORY ====================

  @Post('category')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Buat kategori berita' })
  @ApiCreatedResponse({ type: CategoryEntity })
  createCategory(@Body() dto: CreateCategoryDto) {
    return this.newsService.createCategory(dto);
  }

  @Get('category/all')
  @ApiOperation({
    summary: 'Seluruh kategori berita beserta jumlah beritanya',
    description:
      'Tidak dipaginasi. `_count.news` bisa dipakai untuk mematikan tombol hapus sebelum ditekan.',
  })
  @ApiOkResponse({ type: [CategoryEntity] })
  findAllCategories() {
    return this.newsService.findAllCategories();
  }

  @Get('category/:id')
  @ApiOperation({ summary: 'Detail kategori berita' })
  @ApiOkResponse({ type: CategoryEntity })
  findCategoryById(@Param('id') id: string) {
    return this.newsService.findCategoryById(id);
  }

  @Patch('category/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Ubah kategori berita' })
  @ApiOkResponse({ type: CategoryEntity })
  updateCategory(@Param('id') id: string, @Body() dto: UpdateCategoryDto) {
    return this.newsService.updateCategory(id, dto);
  }

  @Delete('category/:id')
  @AdminOnly()
  @ApiOperation({
    summary: 'Hapus kategori berita',
    description:
      'Ditolak 400 bila masih ada berita yang memakainya. Periksa `_count.news` lebih dulu.',
  })
  @ApiOkResponse({ type: CategoryEntity })
  removeCategory(@Param('id') id: string) {
    return this.newsService.removeCategory(id);
  }
}
