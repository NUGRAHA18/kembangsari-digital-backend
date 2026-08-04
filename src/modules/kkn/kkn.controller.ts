import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Patch,
  Delete,
  UseGuards,
  ParseEnumPipe,
  Query,
  Req,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { KKNSubProgram } from '@prisma/client';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { OptionalJwtAuthGuard } from '../../auth/guards/optional-jwt-auth.guard';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { KknService } from './kkn.service';
import { CreateKknProgramDto } from './dto/create-kkn-program.dto';
import { UpdateKknProgramDto } from './dto/update-kkn-program.dto';
import { CreateKknActivityDto } from './dto/create-kkn-activity.dto';
import { UpdateKknActivityDto } from './dto/update-kkn-activity.dto';

@ApiTags('KKN')
@Controller('kkn')
export class KknController {
  constructor(private readonly kknService: KknService) {}

  // ==================== PROGRAM ====================

  @Post('program')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  createProgram(@Body() dto: CreateKknProgramDto) {
    return this.kknService.createProgram(dto);
  }

  @Get('program')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  findAllPrograms(@Query() query: PaginationQueryDto) {
    return this.kknService.findAllPrograms(query);
  }

  @Get('program/active')
  findActivePrograms(@Query() query: PaginationQueryDto) {
    return this.kknService.findActivePrograms(query);
  }

  @Get('program/sub/:subProgram')
  @UseGuards(OptionalJwtAuthGuard)
  findProgramsBySubProgram(
    @Param('subProgram', new ParseEnumPipe(KKNSubProgram))
    subProgram: KKNSubProgram,
    @Query() query: PaginationQueryDto,
    @Req() req: any,
  ) {
    return this.kknService.findProgramsBySubProgram(
      subProgram,
      query,
      Boolean(req.user),
    );
  }

  @Get('program/:slug')
  @UseGuards(OptionalJwtAuthGuard)
  findProgramBySlug(@Param('slug') slug: string, @Req() req: any) {
    return this.kknService.findProgramBySlug(slug, Boolean(req.user));
  }

  @Patch('program/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  updateProgram(@Param('id') id: string, @Body() dto: UpdateKknProgramDto) {
    return this.kknService.updateProgram(id, dto);
  }

  @Delete('program/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  removeProgram(@Param('id') id: string) {
    return this.kknService.removeProgram(id);
  }

  // ==================== ACTIVITY ====================

  @Post('activity')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  createActivity(@Body() dto: CreateKknActivityDto) {
    return this.kknService.createActivity(dto);
  }

  @Get('activity/program/:programId')
  findActivitiesByProgram(
    @Param('programId') programId: string,
    @Query() query: PaginationQueryDto,
  ) {
    return this.kknService.findActivitiesByProgram(programId, query);
  }

  @Get('activity/:id')
  findActivityById(@Param('id') id: string) {
    return this.kknService.findActivityById(id);
  }

  @Patch('activity/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  updateActivity(@Param('id') id: string, @Body() dto: UpdateKknActivityDto) {
    return this.kknService.updateActivity(id, dto);
  }

  @Delete('activity/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  removeActivity(@Param('id') id: string) {
    return this.kknService.removeActivity(id);
  }
}
