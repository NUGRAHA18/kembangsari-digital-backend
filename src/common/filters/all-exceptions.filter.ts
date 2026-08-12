import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';

/**
 * Jaring terakhir untuk galat yang tidak berupa HttpException.
 *
 * Tanpa ini, apa pun yang dilempar di luar dugaan — misalnya createClient()
 * milik Supabase yang menolak URL yang salah bentuk — sampai ke client
 * sebagai `{"statusCode":500,"message":"Internal server error"}` dan tidak
 * meninggalkan jejak apa pun di log. Itulah yang membuat bug A-1 terlihat
 * seperti persoalan folder `peta`, padahal seluruh unggahan gagal.
 *
 * Yang berubah hanya sisi log: isi respons untuk client tetap ringkas dan
 * tidak membocorkan stack trace. Yang bertambah adalah `path` dan `method`,
 * supaya laporan dari frontend bisa langsung dicocokkan dengan barisnya
 * di log Render.
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger('UnhandledException');

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    // HttpException sudah membawa status dan pesannya sendiri; diteruskan
    // apa adanya supaya kontrak yang sudah dipakai frontend tidak berubah.
    if (exception instanceof HttpException) {
      response.status(exception.getStatus()).json(exception.getResponse());
      return;
    }

    const message =
      exception instanceof Error ? exception.message : String(exception);

    this.logger.error(
      `${request.method} ${request.originalUrl} -> ${message}`,
      exception instanceof Error ? exception.stack : undefined,
    );

    response.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      message: 'Terjadi kesalahan pada server',
      error: 'Internal Server Error',
      path: request.originalUrl,
      method: request.method,
    });
  }
}
