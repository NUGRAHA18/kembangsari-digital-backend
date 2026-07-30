import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Patch,
  Delete,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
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
  findAll() {
    return this.monographyService.findAll();
  }

  @Get('published')
  findPublished() {
    return this.monographyService.findPublished();
  }

  @Get('year/:year')
  findByYear(@Param('year') year: string) {
    return this.monographyService.findByYear(parseInt(year));
  }

  @Get(':id')
  findById(@Param('id') id: string) {
    return this.monographyService.findById(id);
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
