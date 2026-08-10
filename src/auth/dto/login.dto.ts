import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsString } from 'class-validator';

export class LoginDto {
  @ApiProperty({
    description: 'Email pengelola',
    example: 'admin@kembangsari.id',
  })
  @IsEmail()
  @IsNotEmpty()
  email!: string;

  @ApiProperty({ description: 'Kata sandi', example: 'rahasia123' })
  @IsString()
  @IsNotEmpty()
  password!: string;
}
