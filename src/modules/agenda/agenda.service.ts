import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import {
  buildSearchFilter,
  paginate,
  resolvePagination,
} from '../../common/utils/pagination.util';
import { generateUniqueSlug } from '../../common/utils/slug.util';
import { CreateAgendaDto } from './dto/create-agenda.dto';
import { UpdateAgendaDto } from './dto/update-agenda.dto';

@Injectable()
export class AgendaService {
  constructor(private prisma: PrismaService) {}

  async create(dto: CreateAgendaDto) {
    const slug = dto.slug ?? (await this.buildSlug(dto.title));
    return this.prisma.agenda.create({ data: { ...dto, slug } });
  }

  private buildSlug(title: string) {
    return generateUniqueSlug(
      title,
      async (slug) => (await this.prisma.agenda.count({ where: { slug } })) > 0,
      'agenda',
    );
  }

  async findAll(query?: PaginationQueryDto) {
    const { page, limit, skip, take } = resolvePagination(query);
    const where = {
      ...buildSearchFilter(query?.search, ['title', 'description', 'location']),
    };

    const [data, total] = await this.prisma.$transaction([
      this.prisma.agenda.findMany({
        where,
        skip,
        take,
        orderBy: { startDate: 'desc' },
      }),
      this.prisma.agenda.count({ where }),
    ]);

    return paginate(data, total, page, limit);
  }

  async findUpcoming(query?: PaginationQueryDto) {
    const { page, limit, skip, take } = resolvePagination(query);
    const where = {
      startDate: { gte: new Date() },
      ...buildSearchFilter(query?.search, ['title', 'description', 'location']),
    };

    const [data, total] = await this.prisma.$transaction([
      this.prisma.agenda.findMany({
        where,
        skip,
        take,
        orderBy: { startDate: 'asc' },
      }),
      this.prisma.agenda.count({ where }),
    ]);

    return paginate(data, total, page, limit);
  }

  /**
   * Menerima cuid maupun slug pada URL yang sama, sehingga tautan yang
   * sudah beredar (`/agenda/<id>`) tetap hidup sementara halaman detail
   * frontend memakai slug yang bisa dibagikan ke grup WhatsApp.
   */
  async findByIdOrSlug(idOrSlug: string) {
    const agenda = await this.prisma.agenda.findFirst({
      where: { OR: [{ id: idOrSlug }, { slug: idOrSlug }] },
    });
    if (!agenda) throw new NotFoundException('Agenda tidak ditemukan');
    return agenda;
  }

  async findById(id: string) {
    const agenda = await this.prisma.agenda.findUnique({ where: { id } });
    if (!agenda) throw new NotFoundException('Agenda tidak ditemukan');
    return agenda;
  }

  async update(id: string, dto: UpdateAgendaDto) {
    await this.findById(id);
    return this.prisma.agenda.update({ where: { id }, data: dto });
  }

  async remove(id: string) {
    await this.findById(id);
    return this.prisma.agenda.delete({ where: { id } });
  }
}
