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
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { OptionalJwtAuthGuard } from '../../auth/guards/optional-jwt-auth.guard';
import { NewsService } from './news.service';
import { NewsQueryDto } from './dto/news-query.dto';
import { CreateNewsDto } from './dto/create-news.dto';
import { UpdateNewsDto } from './dto/update-news.dto';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';

@ApiTags('News')
@Controller('news')
export class NewsController {
  constructor(private readonly newsService: NewsService) {}

  // ==================== NEWS ====================

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  createNews(@Body() dto: CreateNewsDto, @Req() req: any) {
    return this.newsService.createNews(dto, req.user.id);
  }

  @Get()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  findAllNews(@Query() query: NewsQueryDto) {
    return this.newsService.findAllNews(query);
  }

  // Harus dideklarasikan sebelum @Get(':slug'), kalau tidak "published"
  // akan tertangkap sebagai slug berita.
  @Get('published')
  findAllPublished(@Query() query: NewsQueryDto) {
    return this.newsService.findAllPublished(query);
  }

  @Get(':slug')
  @UseGuards(OptionalJwtAuthGuard)
  findNewsBySlug(@Param('slug') slug: string, @Req() req: any) {
    return this.newsService.findNewsBySlug(slug, Boolean(req.user));
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  updateNews(@Param('id') id: string, @Body() dto: UpdateNewsDto) {
    return this.newsService.updateNews(id, dto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  removeNews(@Param('id') id: string) {
    return this.newsService.removeNews(id);
  }

  // ==================== CATEGORY ====================

  @Post('category')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  createCategory(@Body() dto: CreateCategoryDto) {
    return this.newsService.createCategory(dto);
  }

  @Get('category/all')
  findAllCategories() {
    return this.newsService.findAllCategories();
  }

  @Get('category/:id')
  findCategoryById(@Param('id') id: string) {
    return this.newsService.findCategoryById(id);
  }

  @Patch('category/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  updateCategory(@Param('id') id: string, @Body() dto: UpdateCategoryDto) {
    return this.newsService.updateCategory(id, dto);
  }

  @Delete('category/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  removeCategory(@Param('id') id: string) {
    return this.newsService.removeCategory(id);
  }
}
