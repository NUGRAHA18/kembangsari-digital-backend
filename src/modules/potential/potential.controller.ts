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
import { PotentialService } from './potential.service';
import { CreatePotentialDto } from './dto/create-potential.dto';
import { UpdatePotentialDto } from './dto/update-potential.dto';
import { CreatePotentialImageDto } from './dto/create-potential-image.dto';
import { UpdatePotentialImageDto } from './dto/update-potential-image.dto';

@ApiTags('Potential')
@Controller('potential')
export class PotentialController {
  constructor(private readonly potentialService: PotentialService) {}

  // ==================== POTENTIAL ====================

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  create(@Body() dto: CreatePotentialDto) {
    return this.potentialService.create(dto);
  }

  @Get()
  findAll() {
    return this.potentialService.findAll();
  }

  @Get('active')
  findActive() {
    return this.potentialService.findActive();
  }

  @Get(':slug')
  findBySlug(@Param('slug') slug: string) {
    return this.potentialService.findBySlug(slug);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  update(@Param('id') id: string, @Body() dto: UpdatePotentialDto) {
    return this.potentialService.update(id, dto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  remove(@Param('id') id: string) {
    return this.potentialService.remove(id);
  }

  // ==================== IMAGE ====================

  @Post('image')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  createImage(@Body() dto: CreatePotentialImageDto) {
    return this.potentialService.createImage(dto);
  }

  @Get('image/potential/:potentialId')
  findImagesByPotential(@Param('potentialId') potentialId: string) {
    return this.potentialService.findImagesByPotential(potentialId);
  }

  @Get('image/:id')
  findImageById(@Param('id') id: string) {
    return this.potentialService.findImageById(id);
  }

  @Patch('image/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  updateImage(@Param('id') id: string, @Body() dto: UpdatePotentialImageDto) {
    return this.potentialService.updateImage(id, dto);
  }

  @Delete('image/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  removeImage(@Param('id') id: string) {
    return this.potentialService.removeImage(id);
  }
}
