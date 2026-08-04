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
import { MonographyService } from './monography.service';
import { CreatePopulationStatDto } from './dto/create-population-stat.dto';
import { UpdatePopulationStatDto } from './dto/update-population-stat.dto';

@ApiTags('Monography')
@Controller('monography')
export class MonographyController {
  constructor(private readonly monographyService: MonographyService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  create(@Body() dto: CreatePopulationStatDto) {
    return this.monographyService.create(dto);
  }

  @Get()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  findAll(@Query() query: PaginationQueryDto) {
    return this.monographyService.findAll(query);
  }

  @Get('published')
  findPublished(@Query() query: PaginationQueryDto) {
    return this.monographyService.findPublished(query);
  }

  @Get('year/:year')
  @UseGuards(OptionalJwtAuthGuard)
  findByYear(@Param('year') year: string, @Req() req: any) {
    return this.monographyService.findByYear(parseInt(year), Boolean(req.user));
  }

  @Get(':id')
  @UseGuards(OptionalJwtAuthGuard)
  findById(@Param('id') id: string, @Req() req: any) {
    return this.monographyService.findById(id, Boolean(req.user));
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  update(@Param('id') id: string, @Body() dto: UpdatePopulationStatDto) {
    return this.monographyService.update(id, dto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  remove(@Param('id') id: string) {
    return this.monographyService.remove(id);
  }
}
