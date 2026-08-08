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
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { OptionalJwtAuthGuard } from '../../auth/guards/optional-jwt-auth.guard';
import { AdminOnly } from '../../common/decorators/admin-only.decorator';
import { ApiPaginatedOkResponse } from '../../common/decorators/api-paginated-response.decorator';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { AnnouncementService } from './announcement.service';
import { AdminAnnouncementQueryDto } from './dto/announcement-query.dto';
import { CreateAnnouncementDto } from './dto/create-announcement.dto';
import { UpdateAnnouncementDto } from './dto/update-announcement.dto';
import { AnnouncementEntity } from './entities/announcement.entity';

@ApiTags('Announcement')
@Controller('announcement')
export class AnnouncementController {
  constructor(private readonly announcementService: AnnouncementService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Buat pengumuman' })
  @ApiCreatedResponse({ type: AnnouncementEntity })
  create(@Body() dto: CreateAnnouncementDto) {
    return this.announcementService.create(dto);
  }

  @Get()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Daftar pengumuman untuk dashboard, termasuk yang disembunyikan',
    description:
      'Pakai ?isActive=false untuk menghitung berapa pengumuman yang disembunyikan tanpa mengunduh seluruhnya.',
  })
  @ApiPaginatedOkResponse(AnnouncementEntity)
  findAll(@Query() query: AdminAnnouncementQueryDto) {
    return this.announcementService.findAll(query);
  }

  @Get('active')
  @ApiOperation({ summary: 'Daftar pengumuman aktif untuk halaman publik' })
  @ApiPaginatedOkResponse(AnnouncementEntity)
  findActive(@Query() query: PaginationQueryDto) {
    return this.announcementService.findActive(query);
  }

  @Get(':id')
  @UseGuards(OptionalJwtAuthGuard)
  @ApiOperation({
    summary: 'Detail pengumuman',
    description: 'Tanpa token, pengumuman yang disembunyikan dijawab 404.',
  })
  @ApiOkResponse({ type: AnnouncementEntity })
  findById(@Param('id') id: string, @Req() req: any) {
    return this.announcementService.findById(id, Boolean(req.user));
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Ubah pengumuman' })
  @ApiOkResponse({ type: AnnouncementEntity })
  update(@Param('id') id: string, @Body() dto: UpdateAnnouncementDto) {
    return this.announcementService.update(id, dto);
  }

  @Delete(':id')
  @AdminOnly()
  @ApiOperation({ summary: 'Hapus pengumuman' })
  @ApiOkResponse({ type: AnnouncementEntity })
  remove(@Param('id') id: string) {
    return this.announcementService.remove(id);
  }
}
