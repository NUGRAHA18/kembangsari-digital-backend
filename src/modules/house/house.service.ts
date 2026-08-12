import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { FamilyRelation, Prisma } from '@prisma/client';

import {
  paginate,
  resolvePagination,
} from '../../common/utils/pagination.util';
import { generateUniqueSlug } from '../../common/utils/slug.util';
import { PrismaService } from '../../prisma/prisma.service';
import { UploadService } from '../upload/upload.service';
import { CreateFamilyDto } from './dto/create-family.dto';
import { CreateHouseDto } from './dto/create-house.dto';
import { CreateResidentDto } from './dto/create-resident.dto';
import { AdminHouseQueryDto, HouseQueryDto } from './dto/house-query.dto';
import { UpdateFamilyDto } from './dto/update-family.dto';
import { UpdateHouseDto } from './dto/update-house.dto';
import { UpdateResidentDto } from './dto/update-resident.dto';

/**
 * Urutan tampil KK di dalam rumah, dan warga di dalam KK. `order` yang
 * disetel pengelola menang; `createdAt` hanya memutus seri, supaya dua
 * baris ber-`order` sama tidak bertukar tempat setiap kali dibaca.
 */
const FAMILY_ORDER = [
  { order: 'asc' },
  { createdAt: 'asc' },
] satisfies Prisma.FamilyOrderByWithRelationInput[];

const RESIDENT_ORDER = [
  { order: 'asc' },
  { createdAt: 'asc' },
] satisfies Prisma.ResidentOrderByWithRelationInput[];

/**
 * Rumah tidak punya relasi langsung ke Resident, jadi `_count.residents`
 * tidak bisa diminta ke Prisma begitu saja. Yang diambil adalah jumlah
 * jiwa per KK, lalu dijumlahkan di `shapeCounts`.
 */
const FAMILY_COUNT_SELECT = {
  families: { select: { _count: { select: { residents: true } } } },
} satisfies Prisma.HouseInclude;

interface WithFamilyCounts {
  families: { _count: { residents: number } }[];
}

/**
 * Ganti daftar KK bantuan itu dengan `_count: { families, residents }`,
 * bentuk yang dipakai kartu peta untuk menulis "2 KK · 5 jiwa".
 */
function shapeCounts<T extends WithFamilyCounts>(house: T) {
  const { families, ...rest } = house;

  return {
    ...rest,
    _count: {
      families: families.length,
      residents: families.reduce(
        (total, family) => total + family._count.residents,
        0,
      ),
    },
  };
}

@Injectable()
export class HouseService {
  constructor(
    private prisma: PrismaService,
    private upload: UploadService,
  ) {}

  // ==================== RUMAH ====================

  private buildSlug(label: string) {
    return generateUniqueSlug(
      label,
      async (slug) => (await this.prisma.house.count({ where: { slug } })) > 0,
      'rumah',
    );
  }

  /**
   * Kata kunci dicocokkan juga ke nama penghuni, bukan hanya ke kolom milik
   * rumah. "Cari rumah yang penghuninya bernama X" adalah salah satu alasan
   * warga dipisah menjadi barisnya sendiri, jadi menghilangkannya di sini
   * akan menghapus separuh gunanya.
   */
  private buildWhere(query?: AdminHouseQueryDto): Prisma.HouseWhereInput {
    const keyword = query?.search?.trim();
    const like = { contains: keyword, mode: 'insensitive' } as const;

    return {
      ...(query?.rt ? { rt: query.rt } : {}),
      ...(query?.rw ? { rw: query.rw } : {}),
      ...(query?.isActive !== undefined ? { isActive: query.isActive } : {}),
      ...(keyword
        ? {
            OR: [
              { label: like },
              { address: like },
              { note: like },
              { families: { some: { residents: { some: { name: like } } } } },
            ],
          }
        : {}),
    };
  }

  async create(dto: CreateHouseDto) {
    const slug = await this.buildSlug(dto.label);

    const created = await this.prisma.house.create({
      data: { ...dto, slug },
      include: FAMILY_COUNT_SELECT,
    });

    return shapeCounts(created);
  }

  async findAll(query?: AdminHouseQueryDto) {
    const { page, limit, skip, take } = resolvePagination(query);
    const where = this.buildWhere(query);

    const [data, total] = await this.prisma.$transaction([
      this.prisma.house.findMany({
        where,
        skip,
        take,
        orderBy: [{ rw: 'asc' }, { rt: 'asc' }, { label: 'asc' }],
        include: FAMILY_COUNT_SELECT,
      }),
      this.prisma.house.count({ where }),
    ]);

    return paginate(data.map(shapeCounts), total, page, limit);
  }

  /**
   * Sengaja TIDAK dipaginasi, sama alasannya dengan /maps/marker/active:
   * peta harus menggambar seluruh titik sekaligus, bukan 10 per halaman.
   */
  async findActive(query?: HouseQueryDto) {
    const houses = await this.prisma.house.findMany({
      where: this.buildWhere({ ...query, isActive: true }),
      orderBy: [{ rw: 'asc' }, { rt: 'asc' }, { label: 'asc' }],
      include: FAMILY_COUNT_SELECT,
    });

    return houses.map(shapeCounts);
  }

  /**
   * Menerima cuid maupun slug pada URL yang sama, seperti agenda dan UMKM.
   * Rumah yang disembunyikan hanya boleh dibaca pemanggil bertoken, supaya
   * keberadaannya tidak bocor lewat tebakan slug.
   */
  async findByIdOrSlug(idOrSlug: string, includeInactive = false) {
    const house = await this.prisma.house.findFirst({
      where: {
        OR: [{ id: idOrSlug }, { slug: idOrSlug }],
        ...(includeInactive ? {} : { isActive: true }),
      },
      include: {
        families: {
          orderBy: FAMILY_ORDER,
          include: { residents: { orderBy: RESIDENT_ORDER } },
        },
      },
    });

    if (!house) throw new NotFoundException('Rumah tidak ditemukan');

    // Detail sudah membawa seluruh penghuninya, tetapi `_count` tetap ikut
    // supaya frontend memakai satu sumber angka yang sama di kartu peta
    // maupun di halaman detail.
    return {
      ...house,
      _count: {
        families: house.families.length,
        residents: house.families.reduce(
          (total, family) => total + family.residents.length,
          0,
        ),
      },
    };
  }

  private async findHouseOrFail(id: string) {
    const house = await this.prisma.house.findUnique({ where: { id } });
    if (!house) throw new NotFoundException('Rumah tidak ditemukan');
    return house;
  }

  async update(id: string, dto: UpdateHouseDto) {
    const existing = await this.findHouseOrFail(id);

    const updated = await this.prisma.house.update({
      where: { id },
      data: dto,
      include: FAMILY_COUNT_SELECT,
    });

    if ('photo' in dto && existing.photo !== updated.photo) {
      await this.upload.removeMany([existing.photo]);
    }

    return shapeCounts(updated);
  }

  /**
   * KK dan warganya ikut terhapus lewat `onDelete: Cascade` di schema —
   * satu pernyataan DELETE, jadi tidak mungkin tersisa KK yatim kalau
   * koneksinya putus di tengah jalan.
   */
  async remove(id: string) {
    const house = await this.findHouseOrFail(id);
    const deleted = await this.prisma.house.delete({ where: { id } });

    await this.upload.removeMany([house.photo]);

    return deleted;
  }

  // ==================== KK ====================

  /** Nomor urut berikutnya, dipakai saat `order` tidak dikirim. */
  private async nextFamilyOrder(tx: Prisma.TransactionClient, houseId: string) {
    const last = await tx.family.findFirst({
      where: { houseId },
      orderBy: { order: 'desc' },
      select: { order: true },
    });

    return last ? last.order + 1 : 0;
  }

  private async nextResidentOrder(
    tx: Prisma.TransactionClient,
    familyId: string,
  ) {
    const last = await tx.resident.findFirst({
      where: { familyId },
      orderBy: { order: 'desc' },
      select: { order: true },
    });

    return last ? last.order + 1 : 0;
  }

  async createFamily(dto: CreateFamilyDto) {
    await this.findHouseOrFail(dto.houseId);

    return this.prisma.$transaction(async (tx) => {
      const { houseId } = dto;

      return tx.family.create({
        data: {
          ...dto,
          order: dto.order ?? (await this.nextFamilyOrder(tx, houseId)),
        },
        include: { residents: { orderBy: RESIDENT_ORDER } },
      });
    });
  }

  private async findFamilyOrFail(id: string) {
    const family = await this.prisma.family.findUnique({ where: { id } });
    if (!family) throw new NotFoundException('KK tidak ditemukan');
    return family;
  }

  async updateFamily(id: string, dto: UpdateFamilyDto) {
    await this.findFamilyOrFail(id);

    return this.prisma.family.update({
      where: { id },
      data: dto,
      include: { residents: { orderBy: RESIDENT_ORDER } },
    });
  }

  async removeFamily(id: string) {
    await this.findFamilyOrFail(id);
    return this.prisma.family.delete({ where: { id } });
  }

  // ==================== WARGA ====================

  /**
   * Melepas penanda kepala keluarga dari warga lain di KK yang sama.
   * Selalu dipanggil di dalam transaksi, supaya tidak pernah ada saat dua
   * orang sama-sama tercatat sebagai kepala keluarga.
   *
   * Yang lama menjadi LAINNYA, bukan ditebak menjadi ISTRI atau SUAMI:
   * backend tidak tahu hubungan sebenarnya, dan menebaknya berarti menaruh
   * data karangan di baris warga sungguhan. LAINNYA terbaca sebagai "perlu
   * dibetulkan pendata", dan itu memang keadaannya.
   */
  private async demoteOtherHeads(
    tx: Prisma.TransactionClient,
    familyId: string,
    exceptId?: string,
  ) {
    await tx.resident.updateMany({
      where: {
        familyId,
        relation: FamilyRelation.KEPALA_KELUARGA,
        ...(exceptId ? { id: { not: exceptId } } : {}),
      },
      data: { relation: FamilyRelation.LAINNYA },
    });
  }

  /**
   * Mengangkat warga teratas menjadi kepala keluarga bila KK-nya masih
   * berisi orang tetapi tidak ada satu pun yang bertanda. Tanpa ini,
   * menghapus kepala keluarga meninggalkan KK yang tidak punya nama untuk
   * ditebalkan di kartu rumah — dan frontend sudah sepakat tidak menambal
   * keadaan itu sendiri.
   *
   * `exceptId` dipakai saat penanda sedang dilepas dari seseorang: tanpa
   * itu, orang yang sama langsung terpilih kembali dan permintaan
   * pengelola tidak berbuat apa-apa.
   */
  private async ensureHead(
    tx: Prisma.TransactionClient,
    familyId: string,
    exceptId?: string,
  ) {
    const stillHead = await tx.resident.count({
      where: { familyId, relation: FamilyRelation.KEPALA_KELUARGA },
    });
    if (stillHead > 0) return;

    const replacement = await tx.resident.findFirst({
      where: { familyId, ...(exceptId ? { id: { not: exceptId } } : {}) },
      orderBy: RESIDENT_ORDER,
    });
    if (!replacement) return;

    await tx.resident.update({
      where: { id: replacement.id },
      data: { relation: FamilyRelation.KEPALA_KELUARGA },
    });
  }

  async createResident(dto: CreateResidentDto) {
    await this.findFamilyOrFail(dto.familyId);

    return this.prisma.$transaction(async (tx) => {
      const { familyId } = dto;

      if (dto.relation === FamilyRelation.KEPALA_KELUARGA) {
        await this.demoteOtherHeads(tx, familyId);
      }

      const created = await tx.resident.create({
        data: {
          ...dto,
          order: dto.order ?? (await this.nextResidentOrder(tx, familyId)),
        },
      });

      // Warga pertama sebuah KK selalu menjadi kepala keluarga, diminta
      // atau tidak — sama seperti gambar pertama sebuah UMKM.
      await this.ensureHead(tx, familyId);

      // Dibaca ulang, bukan mengembalikan hasil create: ensureHead bisa
      // baru saja mengubah `relation` baris ini, dan respons tidak boleh
      // menyebut nilai yang sudah tidak berlaku.
      return tx.resident.findUniqueOrThrow({ where: { id: created.id } });
    });
  }

  private async findResidentOrFail(id: string) {
    const resident = await this.prisma.resident.findUnique({ where: { id } });
    if (!resident) throw new NotFoundException('Warga tidak ditemukan');
    return resident;
  }

  async updateResident(id: string, dto: UpdateResidentDto) {
    const existing = await this.findResidentOrFail(id);

    return this.prisma.$transaction(async (tx) => {
      if (dto.relation === FamilyRelation.KEPALA_KELUARGA) {
        await this.demoteOtherHeads(tx, existing.familyId, id);
      }

      const releasingHead =
        dto.relation !== undefined &&
        dto.relation !== FamilyRelation.KEPALA_KELUARGA &&
        existing.relation === FamilyRelation.KEPALA_KELUARGA;

      // Melepas penanda dari satu-satunya penghuni meninggalkan KK yang
      // berisi orang tetapi tanpa kepala keluarga. Ditolak di gerbang
      // dengan kalimat yang menyebut jalan keluarnya, bukan diterima lalu
      // diam-diam dibatalkan.
      if (releasingHead) {
        const others = await tx.resident.count({
          where: { familyId: existing.familyId, id: { not: id } },
        });
        if (others === 0) {
          throw new BadRequestException(
            'Warga ini satu-satunya penghuni KK, jadi penanda kepala keluarganya tidak bisa dilepas. Tambahkan penghuni lain lebih dulu, atau hapus warga ini.',
          );
        }
      }

      await tx.resident.update({ where: { id }, data: dto });

      await this.ensureHead(
        tx,
        existing.familyId,
        releasingHead ? id : undefined,
      );

      return tx.resident.findUniqueOrThrow({ where: { id } });
    });
  }

  async removeResident(id: string) {
    const resident = await this.findResidentOrFail(id);

    return this.prisma.$transaction(async (tx) => {
      const deleted = await tx.resident.delete({ where: { id } });
      // Menghapus kepala keluarga mengangkat penghuni berikutnya.
      await this.ensureHead(tx, resident.familyId);
      return deleted;
    });
  }

  // ==================== RINGKASAN ====================

  /**
   * Ringkasan per RT untuk halaman monografi dan legenda peta.
   *
   * Dijumlahkan di sini, bukan di browser warga: tanpa endpoint ini
   * satu-satunya cara mendapat angkanya adalah mengunduh ketujuh puluh
   * rumah beserta seluruh penghuninya hanya untuk dijumlahkan.
   *
   * Penjumlahannya sendiri dilakukan di memori atas satu query, bukan
   * lewat groupBy berlapis: jumlah rumah dalam satu padukuhan berada di
   * kisaran puluhan, dan SQL yang harus dibaca orang berikutnya lebih
   * mahal daripada seratus baris yang dijumlahkan sekali.
   *
   * Hanya rumah aktif yang dihitung — angkanya dipakai di halaman publik,
   * dan rumah yang sengaja disembunyikan tidak seharusnya ikut menambah
   * jumlah jiwa yang terbaca warga.
   */
  async summary() {
    const houses = await this.prisma.house.findMany({
      where: { isActive: true },
      select: {
        rw: true,
        rt: true,
        families: { select: { _count: { select: { residents: true } } } },
      },
    });

    const perRt = new Map<
      string,
      {
        rw: string;
        rt: string;
        houses: number;
        families: number;
        residents: number;
      }
    >();

    for (const house of houses) {
      const key = `${house.rw}/${house.rt}`;
      const row = perRt.get(key) ?? {
        rw: house.rw,
        rt: house.rt,
        houses: 0,
        families: 0,
        residents: 0,
      };

      row.houses += 1;
      row.families += house.families.length;
      row.residents += house.families.reduce(
        (total, family) => total + family._count.residents,
        0,
      );

      perRt.set(key, row);
    }

    // RT/RW berupa teks, jadi urutannya dibandingkan secara numerik:
    // tanpa itu "10" mendahului "6", dan legenda peta terbaca kacau.
    const byNumber = (a: string, b: string) =>
      a.localeCompare(b, 'id', { numeric: true });

    return [...perRt.values()].sort(
      (a, b) => byNumber(a.rw, b.rw) || byNumber(a.rt, b.rt),
    );
  }
}
