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
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { OptionalJwtAuthGuard } from '../../auth/guards/optional-jwt-auth.guard';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { UmkmService } from './umkm.service';
import { CreateUmkmDto } from './dto/create-umkm.dto';
import { UpdateUmkmDto } from './dto/update-umkm.dto';
import { CreateUmkmImageDto } from './dto/create-umkm-image.dto';
import { UpdateUmkmImageDto } from './dto/update-umkm-image.dto';

@ApiTags('UMKM')
@Controller('umkm')
export class UmkmController {
  constructor(private readonly umkmService: UmkmService) {}

  // ==================== UMKM ====================

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  create(@Body() dto: CreateUmkmDto) {
    return this.umkmService.create(dto);
  }

  @Get()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  findAll(@Query() query: PaginationQueryDto) {
    return this.umkmService.findAll(query);
  }

  @Get('active')
  findActive(@Query() query: PaginationQueryDto) {
    return this.umkmService.findActive(query);
  }

  @Get(':slug')
  @UseGuards(OptionalJwtAuthGuard)
  findBySlug(@Param('slug') slug: string, @Req() req: any) {
    return this.umkmService.findBySlug(slug, Boolean(req.user));
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  update(@Param('id') id: string, @Body() dto: UpdateUmkmDto) {
    return this.umkmService.update(id, dto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  remove(@Param('id') id: string) {
    return this.umkmService.remove(id);
  }

  // ==================== IMAGE ====================

  @Post('image')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  createImage(@Body() dto: CreateUmkmImageDto) {
    return this.umkmService.createImage(dto);
  }

  @Get('image/umkm/:umkmId')
  findImagesByUmkm(@Param('umkmId') umkmId: string) {
    return this.umkmService.findImagesByUmkm(umkmId);
  }

  @Get('image/:id')
  findImageById(@Param('id') id: string) {
    return this.umkmService.findImageById(id);
  }

  @Patch('image/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  updateImage(@Param('id') id: string, @Body() dto: UpdateUmkmImageDto) {
    return this.umkmService.updateImage(id, dto);
  }

  @Delete('image/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  removeImage(@Param('id') id: string) {
    return this.umkmService.removeImage(id);
  }
}
