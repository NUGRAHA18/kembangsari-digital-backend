import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

/**
 * Sama seperti JwtAuthGuard, tetapi permintaan tanpa token tetap diteruskan.
 *
 * Dipakai pada endpoint detail yang isinya berbeda untuk publik dan admin:
 * publik hanya boleh melihat data yang sudah terbit, sedangkan admin yang
 * membawa token boleh ikut melihat draf. Tanpa guard ini kita harus memilih
 * salah satu — dan keduanya sama-sama dibutuhkan pada URL yang sama.
 */
@Injectable()
export class OptionalJwtAuthGuard extends AuthGuard('jwt') {
  handleRequest<TUser>(
    err: Error | null,
    user: TUser | false,
  ): TUser | undefined {
    // Token yang tidak valid atau kedaluwarsa diperlakukan sama seperti
    // tidak membawa token sama sekali, bukan sebagai galat. Yang tetap
    // dilempar hanyalah kegagalan tak terduga dari strategi passport.
    if (err) throw err;
    return user || undefined;
  }
}
