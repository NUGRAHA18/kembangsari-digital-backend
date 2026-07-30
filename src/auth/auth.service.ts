import { Injectable, UnauthorizedException } from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';

import { JwtService } from '@nestjs/jwt';

import * as bcrypt from 'bcrypt';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwt: JwtService,
  ) {}

  async login(email: string, password: string) {
    const user = await this.prisma.user.findUnique({
      where: { email },
    });

    if (!user) throw new UnauthorizedException('Email atau Password salah');

    const match = await bcrypt.compare(password, user.password);

    if (!match) throw new UnauthorizedException('Email atau Password salah');

    const token = this.jwt.sign({
      sub: user.id,
      email: user.email,
      role: user.role,
    });

    // Jangan pernah kembalikan hash password ke client
    const { password: _password, ...safeUser } = user;

    return {
      accessToken: token,
      user: safeUser,
    };
  }
}
