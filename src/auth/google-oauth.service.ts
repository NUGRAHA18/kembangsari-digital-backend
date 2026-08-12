import {
  Injectable,
  Logger,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

const GOOGLE_AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
const GOOGLE_TOKEN_URL = 'https://oauth2.googleapis.com/token';
const GOOGLE_USERINFO_URL = 'https://openidconnect.googleapis.com/v1/userinfo';

export interface GoogleProfile {
  email: string;
  name?: string;
}

/**
 * Bagian yang berbicara dengan Google saja. Aturan siapa yang boleh masuk
 * tidak ada di sini — itu milik AuthService, supaya keputusan keamanannya
 * berada di satu tempat dan tidak tercampur dengan urusan HTTP.
 */
@Injectable()
export class GoogleOAuthService {
  private readonly logger = new Logger(GoogleOAuthService.name);

  constructor(private readonly config: ConfigService) {}

  /**
   * Dibersihkan dari tanda kutip dan spasi, sama seperti pada UploadService.
   * Panel environment menyimpan nilainya apa adanya, dan satu tanda kutip
   * yang ikut tersalin sudah cukup untuk membuat seluruh alur gagal dengan
   * pesan yang tidak menyebutkan sebabnya.
   */
  private readEnv(key: string): string | undefined {
    const raw = this.config.get<string>(key)?.trim();
    if (!raw) return undefined;

    const unquoted = raw.replace(/^['"]|['"]$/g, '').trim();
    return unquoted || undefined;
  }

  private requireConfig() {
    const clientId = this.readEnv('GOOGLE_CLIENT_ID');
    const clientSecret = this.readEnv('GOOGLE_CLIENT_SECRET');
    const callbackUrl = this.readEnv('GOOGLE_CALLBACK_URL');

    if (!clientId || !clientSecret || !callbackUrl) {
      throw new ServiceUnavailableException(
        'Masuk dengan Google belum aktif. Isi GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, dan GOOGLE_CALLBACK_URL di environment terlebih dahulu.',
      );
    }

    return { clientId, clientSecret, callbackUrl };
  }

  /** URL layar persetujuan Google, lengkap dengan `state`. */
  buildAuthUrl(state: string): string {
    const { clientId, callbackUrl } = this.requireConfig();

    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: callbackUrl,
      response_type: 'code',
      scope: 'openid email profile',
      // Pengelola sering berbagi peramban dengan akun pribadinya, jadi
      // layar pemilihan akun selalu ditampilkan alih-alih langsung memakai
      // sesi Google yang kebetulan sedang aktif.
      prompt: 'select_account',
      state,
    });

    return `${GOOGLE_AUTH_URL}?${params.toString()}`;
  }

  /**
   * Tukar `code` dari Google menjadi profil penggunanya.
   *
   * Kegagalan di sini selalu menjadi 401, bukan 500: yang paling mungkin
   * salah adalah `code` yang sudah kedaluwarsa atau sudah dipakai, dan itu
   * kesalahan permintaan, bukan kesalahan server.
   */
  async fetchProfile(code: string): Promise<GoogleProfile> {
    const { clientId, clientSecret, callbackUrl } = this.requireConfig();

    const tokenResponse = await fetch(GOOGLE_TOKEN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: callbackUrl,
        grant_type: 'authorization_code',
      }),
    });

    if (!tokenResponse.ok) {
      this.logger.warn(
        `Penukaran code ke Google gagal (${tokenResponse.status}): ${await tokenResponse.text()}`,
      );
      throw new UnauthorizedException(
        'Kode dari Google tidak bisa ditukar. Coba masuk sekali lagi.',
      );
    }

    const { access_token: accessToken } = (await tokenResponse.json()) as {
      access_token?: string;
    };

    if (!accessToken) {
      throw new UnauthorizedException(
        'Google tidak mengembalikan token akses.',
      );
    }

    const profileResponse = await fetch(GOOGLE_USERINFO_URL, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    if (!profileResponse.ok) {
      this.logger.warn(
        `Pengambilan profil Google gagal (${profileResponse.status})`,
      );
      throw new UnauthorizedException('Profil Google tidak bisa dibaca.');
    }

    const profile = (await profileResponse.json()) as {
      email?: string;
      email_verified?: boolean;
      name?: string;
    };

    if (!profile.email) {
      throw new UnauthorizedException(
        'Akun Google ini tidak membagikan alamat emailnya.',
      );
    }

    // Email yang belum diverifikasi Google tidak membuktikan kepemilikan,
    // dan seluruh pencocokan ke tabel User bertumpu pada email.
    if (profile.email_verified === false) {
      throw new UnauthorizedException(
        'Alamat email akun Google ini belum diverifikasi Google.',
      );
    }

    return { email: profile.email.toLowerCase(), name: profile.name };
  }
}
