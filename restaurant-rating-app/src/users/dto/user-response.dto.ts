import { ApiProperty } from '@nestjs/swagger';
import type { PublicUser } from '../public-user.js';

export class UserResponseDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ example: 'henkie' })
  username: string;

  @ApiProperty({ example: '2026-01-01T00:00:00.000Z', format: 'date-time' })
  createdAt: string;

  static from(user: PublicUser): UserResponseDto {
    return {
      id: user.id,
      username: user.username,
      createdAt: user.createdAt.toISOString(),
    };
  }
}
