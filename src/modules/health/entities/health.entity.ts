import { ApiProperty } from '@nestjs/swagger';

export class HealthEntity {
  @ApiProperty({ example: true })
  success: boolean;

  @ApiProperty({ example: 'Kembangsari Digital Backend is running' })
  message: string;

  @ApiProperty({ type: String, format: 'date-time' })
  timestamp: Date;
}
