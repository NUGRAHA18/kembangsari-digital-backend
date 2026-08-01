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
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { NewsService } from './news.service';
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
  findAllNews(@Query() query: PaginationQueryDto) {
    return this.newsService.findAllNews(query);
  }

  @Get(':slug')
  findNewsBySlug(@Param('slug') slug: string) {
    return this.newsService.findNewsBySlug(slug);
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
