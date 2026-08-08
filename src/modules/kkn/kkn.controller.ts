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
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { KKNSubProgram } from '@prisma/client';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { OptionalJwtAuthGuard } from '../../auth/guards/optional-jwt-auth.guard';
import { AdminOnly } from '../../common/decorators/admin-only.decorator';
import { ApiPaginatedOkResponse } from '../../common/decorators/api-paginated-response.decorator';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { KknService } from './kkn.service';
import {
  AdminKknProgramQueryDto,
  KknProgramQueryDto,
} from './dto/kkn-program-query.dto';
import { CreateKknProgramDto } from './dto/create-kkn-program.dto';
import { UpdateKknProgramDto } from './dto/update-kkn-program.dto';
import { CreateKknActivityDto } from './dto/create-kkn-activity.dto';
import { UpdateKknActivityDto } from './dto/update-kkn-activity.dto';
import {
  KknActivityEntity,
  KknProgramDetailEntity,
  KknProgramEntity,
} from './entities/kkn.entity';

@ApiTags('KKN')
@Controller('kkn')
export class KknController {
  constructor(private readonly kknService: KknService) {}

  // ==================== PROGRAM ====================

  @Post('program')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Buat program KKN' })
  @ApiCreatedResponse({ type: KknProgramEntity })
  createProgram(@Body() dto: CreateKknProgramDto) {
    return this.kknService.createProgram(dto);
  }

  @Get('program')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Daftar program KKN untuk dashboard, termasuk yang nonaktif',
    description:
      'Menerima ?subProgram= dan ?isActive=, sehingga daftar program di dashboard bisa disaring per sub-program tanpa kehilangan program yang sedang disiapkan.',
  })
  @ApiPaginatedOkResponse(KknProgramEntity)
  findAllPrograms(@Query() query: AdminKknProgramQueryDto) {
    return this.kknService.findAllPrograms(query);
  }

  @Get('program/active')
  @ApiOperation({ summary: 'Daftar program KKN aktif untuk halaman publik' })
  @ApiPaginatedOkResponse(KknProgramEntity)
  findActivePrograms(@Query() query: KknProgramQueryDto) {
    return this.kknService.findActivePrograms(query);
  }

  @Get('program/sub/:subProgram')
  @UseGuards(OptionalJwtAuthGuard)
  @ApiOperation({
    summary: 'Program KKN satu sub-program',
    description:
      'Tanpa token hanya program aktif; dengan token seluruhnya. Untuk dashboard, GET /kkn/program?subProgram= lebih dianjurkan karena saringannya bisa digabung dengan ?isActive=.',
  })
  @ApiPaginatedOkResponse(KknProgramEntity)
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
  @ApiOperation({
    summary: 'Detail program KKN beserta seluruh kegiatannya',
    description: 'Tanpa token, program nonaktif dijawab 404.',
  })
  @ApiOkResponse({ type: KknProgramDetailEntity })
  findProgramBySlug(@Param('slug') slug: string, @Req() req: any) {
    return this.kknService.findProgramBySlug(slug, Boolean(req.user));
  }

  @Patch('program/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Ubah program KKN',
    description:
      'Mengganti thumbnail ikut menghapus berkas lama dari bucket penyimpanan.',
  })
  @ApiOkResponse({ type: KknProgramEntity })
  updateProgram(@Param('id') id: string, @Body() dto: UpdateKknProgramDto) {
    return this.kknService.updateProgram(id, dto);
  }

  @Delete('program/:id')
  @AdminOnly()
  @ApiOperation({
    summary: 'Hapus program KKN beserta seluruh kegiatannya',
    description:
      'Kegiatan di bawahnya ikut terhapus — periksa `_count.activities` lebih dulu dan peringatkan pengelola. Foto program dan kegiatan ikut dibuang dari bucket penyimpanan. Mengembalikan program yang dihapus.',
  })
  @ApiOkResponse({ type: KknProgramEntity })
  removeProgram(@Param('id') id: string) {
    return this.kknService.removeProgram(id);
  }

  // ==================== ACTIVITY ====================

  @Post('activity')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Tambah kegiatan pada sebuah program' })
  @ApiCreatedResponse({ type: KknActivityEntity })
  createActivity(@Body() dto: CreateKknActivityDto) {
    return this.kknService.createActivity(dto);
  }

  @Get('activity/program/:programId')
  @ApiOperation({ summary: 'Daftar kegiatan milik satu program' })
  @ApiPaginatedOkResponse(KknActivityEntity)
  findActivitiesByProgram(
    @Param('programId') programId: string,
    @Query() query: PaginationQueryDto,
  ) {
    return this.kknService.findActivitiesByProgram(programId, query);
  }

  @Get('activity/:id')
  @ApiOperation({ summary: 'Detail satu kegiatan' })
  @ApiOkResponse({ type: KknActivityEntity })
  findActivityById(@Param('id') id: string) {
    return this.kknService.findActivityById(id);
  }

  @Patch('activity/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Ubah kegiatan',
    description:
      'Mengganti image ikut menghapus berkas lama dari bucket penyimpanan.',
  })
  @ApiOkResponse({ type: KknActivityEntity })
  updateActivity(@Param('id') id: string, @Body() dto: UpdateKknActivityDto) {
    return this.kknService.updateActivity(id, dto);
  }

  @Delete('activity/:id')
  @AdminOnly()
  @ApiOperation({
    summary: 'Hapus kegiatan',
    description: 'Fotonya ikut dibuang dari bucket penyimpanan.',
  })
  @ApiOkResponse({ type: KknActivityEntity })
  removeActivity(@Param('id') id: string) {
    return this.kknService.removeActivity(id);
  }
}
