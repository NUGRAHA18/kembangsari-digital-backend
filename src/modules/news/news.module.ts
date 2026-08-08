import { Module } from '@nestjs/common';
import { UploadModule } from '../upload/upload.module';
import { NewsController } from './news.controller';
import { NewsService } from './news.service';

@Module({
  imports: [UploadModule],
  controllers: [NewsController],
  providers: [NewsService],
  exports: [NewsService],
})
export class NewsModule {}
