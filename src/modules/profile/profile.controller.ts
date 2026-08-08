import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Patch,
  Delete,
  UseGuards,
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
import { ProfileService } from './profile.service';
import { CreateProfileDto } from './dto/create-profile.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { ProfileEntity } from './entities/profile.entity';

@ApiTags('Profile')
@Controller('profile')
export class ProfileController {
  constructor(private readonly profileService: ProfileService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Buat halaman profil' })
  @ApiCreatedResponse({ type: ProfileEntity })
  create(@Body() dto: CreateProfileDto) {
    return this.profileService.create(dto);
  }

  @Get()
  @ApiOperation({
    summary: 'Seluruh halaman profil',
    description: 'Tidak dipaginasi — jumlahnya sedikit dan jarang berubah.',
  })
  @ApiOkResponse({ type: [ProfileEntity] })
  findAll() {
    return this.profileService.findAll();
  }

  @Get(':slug')
  @ApiOperation({ summary: 'Detail halaman profil berdasarkan slug' })
  @ApiOkResponse({ type: ProfileEntity })
  findBySlug(@Param('slug') slug: string) {
    return this.profileService.findBySlug(slug);
  }

  @Patch(':idOrSlug')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Ubah halaman profil',
    description:
      'Menerima id maupun slug, jadi form profil tidak perlu lagi membawa id sebagai input tersembunyi. Mengganti thumbnail ikut menghapus berkas lama dari bucket penyimpanan.',
  })
  @ApiParam({
    name: 'idOrSlug',
    description: 'id (cuid) atau slug halaman profil',
    example: 'sejarah-padukuhan',
  })
  @ApiOkResponse({ type: ProfileEntity })
  update(@Param('idOrSlug') idOrSlug: string, @Body() dto: UpdateProfileDto) {
    return this.profileService.update(idOrSlug, dto);
  }

  @Delete(':idOrSlug')
  @AdminOnly()
  @ApiOperation({
    summary: 'Hapus halaman profil',
    description:
      'Menerima id maupun slug. Thumbnail-nya ikut dihapus dari bucket penyimpanan.',
  })
  @ApiParam({
    name: 'idOrSlug',
    description: 'id (cuid) atau slug halaman profil',
    example: 'sejarah-padukuhan',
  })
  @ApiOkResponse({ type: ProfileEntity })
  remove(@Param('idOrSlug') idOrSlug: string) {
    return this.profileService.remove(idOrSlug);
  }
}
