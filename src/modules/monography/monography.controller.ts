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
  ParseIntPipe,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { OptionalJwtAuthGuard } from '../../auth/guards/optional-jwt-auth.guard';
import { AdminOnly } from '../../common/decorators/admin-only.decorator';
import { ApiPaginatedOkResponse } from '../../common/decorators/api-paginated-response.decorator';
import { ApiErrorEntity } from '../../common/dto/api-error.dto';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { MonographyService } from './monography.service';
import { AdminMonographyQueryDto } from './dto/monography-query.dto';
import { CreatePopulationStatDto } from './dto/create-population-stat.dto';
import { UpdatePopulationStatDto } from './dto/update-population-stat.dto';
import { PopulationStatEntity } from './entities/population-stat.entity';

@ApiTags('Monography')
@Controller('monography')
export class MonographyController {
  constructor(private readonly monographyService: MonographyService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Tambah data monografi satu tahun',
    description:
      'Satu tahun hanya boleh punya satu baris. Mengirim tahun yang sudah ada dijawab 409.',
  })
  @ApiCreatedResponse({ type: PopulationStatEntity })
  @ApiConflictResponse({
    description: 'Data tahun tersebut sudah ada',
    type: ApiErrorEntity,
  })
  create(@Body() dto: CreatePopulationStatDto) {
    return this.monographyService.create(dto);
  }

  @Get()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Daftar monografi untuk dashboard, termasuk yang belum terbit',
    description:
      'Pakai ?published=false untuk menghitung berapa tahun yang belum terbit tanpa mengunduh seluruhnya. ?search diterima tetapi tidak berpengaruh — monografi tidak punya kolom teks.',
  })
  @ApiPaginatedOkResponse(PopulationStatEntity)
  findAll(@Query() query: AdminMonographyQueryDto) {
    return this.monographyService.findAll(query);
  }

  @Get('published')
  @ApiOperation({ summary: 'Daftar monografi terbit untuk halaman publik' })
  @ApiPaginatedOkResponse(PopulationStatEntity)
  findPublished(@Query() query: PaginationQueryDto) {
    return this.monographyService.findPublished(query);
  }

  @Get('year/:year')
  @UseGuards(OptionalJwtAuthGuard)
  @ApiOperation({
    summary: 'Monografi satu tahun',
    description: 'Tanpa token, tahun yang belum terbit dijawab 404.',
  })
  @ApiOkResponse({ type: PopulationStatEntity })
  findByYear(@Param('year', ParseIntPipe) year: number, @Req() req: any) {
    return this.monographyService.findByYear(year, Boolean(req.user));
  }

  @Get(':id')
  @UseGuards(OptionalJwtAuthGuard)
  @ApiOperation({
    summary: 'Detail monografi berdasarkan id',
    description: 'Tanpa token, data yang belum terbit dijawab 404.',
  })
  @ApiOkResponse({ type: PopulationStatEntity })
  findById(@Param('id') id: string, @Req() req: any) {
    return this.monographyService.findById(id, Boolean(req.user));
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Ubah data monografi',
    description:
      'Kirim employmentData: null untuk mengosongkan seluruh data pekerjaan. Objek kosong {} berarti lain: didata, tetapi tidak ada satu pun kategorinya.',
  })
  @ApiOkResponse({ type: PopulationStatEntity })
  update(@Param('id') id: string, @Body() dto: UpdatePopulationStatDto) {
    return this.monographyService.update(id, dto);
  }

  @Delete(':id')
  @AdminOnly()
  @ApiOperation({ summary: 'Hapus data monografi satu tahun' })
  @ApiOkResponse({ type: PopulationStatEntity })
  remove(@Param('id') id: string) {
    return this.monographyService.remove(id);
  }
}
