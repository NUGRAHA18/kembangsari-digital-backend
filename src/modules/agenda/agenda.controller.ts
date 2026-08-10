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
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { AdminOnly } from '../../common/decorators/admin-only.decorator';
import { ApiPaginatedOkResponse } from '../../common/decorators/api-paginated-response.decorator';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { AgendaService } from './agenda.service';
import { CreateAgendaDto } from './dto/create-agenda.dto';
import { UpdateAgendaDto } from './dto/update-agenda.dto';
import { AgendaEntity } from './entities/agenda.entity';

@ApiTags('Agenda')
@Controller('agenda')
export class AgendaController {
  constructor(private readonly agendaService: AgendaService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Buat agenda kegiatan',
    description: 'Slug dibuat otomatis dari judul bila tidak dikirim.',
  })
  @ApiCreatedResponse({ type: AgendaEntity })
  create(@Body() dto: CreateAgendaDto) {
    return this.agendaService.create(dto);
  }

  @Get()
  @ApiOperation({ summary: 'Daftar agenda, terbaru lebih dulu' })
  @ApiPaginatedOkResponse(AgendaEntity)
  findAll(@Query() query: PaginationQueryDto) {
    return this.agendaService.findAll(query);
  }

  @Get('upcoming')
  @ApiOperation({
    summary: 'Agenda yang belum lewat',
    description: 'Diurutkan dari yang paling dekat.',
  })
  @ApiPaginatedOkResponse(AgendaEntity)
  findUpcoming(@Query() query: PaginationQueryDto) {
    return this.agendaService.findUpcoming(query);
  }

  // Menerima slug maupun cuid, jadi frontend bisa memakai
  // /agenda/posyandu-balita-melati tanpa memutus /agenda/<id>.
  @Get(':idOrSlug')
  @ApiOperation({ summary: 'Detail agenda berdasarkan id atau slug' })
  @ApiParam({
    name: 'idOrSlug',
    description: 'id (cuid) atau slug agenda',
    example: 'posyandu-balita-melati',
  })
  @ApiOkResponse({ type: AgendaEntity })
  findByIdOrSlug(@Param('idOrSlug') idOrSlug: string) {
    return this.agendaService.findByIdOrSlug(idOrSlug);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Ubah agenda' })
  @ApiOkResponse({ type: AgendaEntity })
  update(@Param('id') id: string, @Body() dto: UpdateAgendaDto) {
    return this.agendaService.update(id, dto);
  }

  @Delete(':id')
  @AdminOnly()
  @ApiOperation({ summary: 'Hapus agenda' })
  @ApiOkResponse({ type: AgendaEntity })
  remove(@Param('id') id: string) {
    return this.agendaService.remove(id);
  }
}
