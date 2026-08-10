import { PaginationQueryDto } from '../dto/pagination-query.dto';

export const DEFAULT_PAGE = 1;
export const DEFAULT_LIMIT = 10;

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  lastPage: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface Paginated<T> {
  data: T[];
  meta: PaginationMeta;
}

/**
 * Terjemahkan query ?page & ?limit menjadi argumen skip/take milik Prisma.
 * Nilai default diterapkan di sini juga, supaya service tetap aman
 * walau dipanggil tanpa query sama sekali (misalnya dari seed atau test).
 */
export function resolvePagination(query?: PaginationQueryDto) {
  const page = query?.page ?? DEFAULT_PAGE;
  const limit = query?.limit ?? DEFAULT_LIMIT;

  return { page, limit, skip: (page - 1) * limit, take: limit };
}

/**
 * Bungkus hasil query menjadi bentuk { data, meta } yang konsisten
 * di seluruh endpoint list.
 */
export function paginate<T>(
  data: T[],
  total: number,
  page: number,
  limit: number,
): Paginated<T> {
  const lastPage = total === 0 ? 1 : Math.ceil(total / limit);

  return {
    data,
    meta: {
      total,
      page,
      limit,
      lastPage,
      hasNextPage: page < lastPage,
      hasPrevPage: page > 1,
    },
  };
}

/**
 * Bangun klausa OR "contains" untuk pencarian teks bebas.
 * Mengembalikan undefined bila tidak ada kata kunci, sehingga bisa
 * langsung disebar ke dalam objek `where` tanpa merusak filter lain.
 */
export function buildSearchFilter(
  search: string | undefined,
  fields: string[],
): { OR: Record<string, any>[] } | undefined {
  const keyword = search?.trim();
  if (!keyword) return undefined;

  return {
    OR: fields.map((field) => ({
      [field]: { contains: keyword, mode: 'insensitive' },
    })),
  };
}
