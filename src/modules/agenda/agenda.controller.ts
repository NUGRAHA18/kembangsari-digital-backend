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
import { AgendaService } from './agenda.service';
import { CreateAgendaDto } from './dto/create-agenda.dto';
import { UpdateAgendaDto } from './dto/update-agenda.dto';

@ApiTags('Agenda')
@Controller('agenda')
export class AgendaController {
  constructor(private readonly agendaService: AgendaService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  create(@Body() dto: CreateAgendaDto) {
    return this.agendaService.create(dto);
  }

  @Get()
  findAll(@Query() query: PaginationQueryDto) {
    return this.agendaService.findAll(query);
  }

  @Get('upcoming')
  findUpcoming(@Query() query: PaginationQueryDto) {
    return this.agendaService.findUpcoming(query);
  }

  // Menerima slug maupun cuid, jadi frontend bisa memakai
  // /agenda/posyandu-balita-melati tanpa memutus /agenda/<id>.
  @Get(':idOrSlug')
  findByIdOrSlug(@Param('idOrSlug') idOrSlug: string) {
    return this.agendaService.findByIdOrSlug(idOrSlug);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  update(@Param('id') id: string, @Body() dto: UpdateAgendaDto) {
    return this.agendaService.update(id, dto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  remove(@Param('id') id: string) {
    return this.agendaService.remove(id);
  }
}
