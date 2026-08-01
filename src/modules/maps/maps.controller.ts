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
import { MapsService } from './maps.service';
import { CreateMapCategoryDto } from './dto/create-map-category.dto';
import { UpdateMapCategoryDto } from './dto/update-map-category.dto';
import { CreateMarkerDto } from './dto/create-marker.dto';
import { UpdateMarkerDto } from './dto/update-marker.dto';

@ApiTags('Maps')
@Controller('maps')
export class MapsController {
  constructor(private readonly mapsService: MapsService) {}

  // ==================== CATEGORY ====================

  @Post('category')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  createCategory(@Body() dto: CreateMapCategoryDto) {
    return this.mapsService.createCategory(dto);
  }

  @Get('category')
  findAllCategories() {
    return this.mapsService.findAllCategories();
  }

  @Get('category/:id')
  findCategoryById(@Param('id') id: string) {
    return this.mapsService.findCategoryById(id);
  }

  @Patch('category/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  updateCategory(@Param('id') id: string, @Body() dto: UpdateMapCategoryDto) {
    return this.mapsService.updateCategory(id, dto);
  }

  @Delete('category/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  removeCategory(@Param('id') id: string) {
    return this.mapsService.removeCategory(id);
  }

  // ==================== MARKER ====================

  @Post('marker')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  createMarker(@Body() dto: CreateMarkerDto) {
    return this.mapsService.createMarker(dto);
  }

  @Get('marker')
  findAllMarkers(@Query() query: PaginationQueryDto) {
    return this.mapsService.findAllMarkers(query);
  }

  @Get('marker/active')
  findActiveMarkers() {
    return this.mapsService.findActiveMarkers();
  }

  @Get('marker/category/:categoryId')
  findMarkersByCategory(
    @Param('categoryId') categoryId: string,
    @Query() query: PaginationQueryDto,
  ) {
    return this.mapsService.findMarkersByCategory(categoryId, query);
  }

  @Get('marker/:id')
  findMarkerById(@Param('id') id: string) {
    return this.mapsService.findMarkerById(id);
  }

  @Patch('marker/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  updateMarker(@Param('id') id: string, @Body() dto: UpdateMarkerDto) {
    return this.mapsService.updateMarker(id, dto);
  }

  @Delete('marker/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  removeMarker(@Param('id') id: string) {
    return this.mapsService.removeMarker(id);
  }
}
