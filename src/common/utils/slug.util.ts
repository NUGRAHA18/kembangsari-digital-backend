/**
 * Ubah judul menjadi slug yang aman dipakai di URL.
 * "Posyandu Balita Melati" -> "posyandu-balita-melati"
 */
export function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // buang tanda diakritik
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Cari slug yang belum terpakai. Agenda seperti "Posyandu Balita" berulang
 * tiap bulan dengan judul yang sama persis, jadi tabrakan slug bukan kasus
 * langka — yang kedua menjadi "posyandu-balita-2", dan seterusnya.
 */
export async function generateUniqueSlug(
  source: string,
  isTaken: (slug: string) => Promise<boolean>,
  fallback = 'item',
): Promise<string> {
  const base = slugify(source) || fallback;

  let candidate = base;
  let suffix = 1;

  while (await isTaken(candidate)) {
    suffix += 1;
    candidate = `${base}-${suffix}`;
  }

  return candidate;
}
