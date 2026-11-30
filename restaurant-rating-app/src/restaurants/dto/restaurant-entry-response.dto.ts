import { ApiProperty } from '@nestjs/swagger';
import { RestaurantStatus } from '../restaurant-status.js';
import type { RestaurantEntry } from '../entities/restaurant-entry.entity.js';

export class RestaurantResponseDto {
  @ApiProperty({ example: 3 })
  id: number;

  @ApiProperty({ example: 'Pizza Roma' })
  name: string;

  @ApiProperty({ example: 'Amsterdam' })
  location: string;

  @ApiProperty({ type: String, nullable: true, example: 'Italian' })
  cuisine: string | null;
}

export class RestaurantEntryResponseDto {
  @ApiProperty({ example: 10 })
  id: number;

  @ApiProperty({ type: RestaurantResponseDto })
  restaurant: RestaurantResponseDto;

  @ApiProperty({ type: String, nullable: true })
  note: string | null;

  @ApiProperty({ type: Number, nullable: true, minimum: 1, maximum: 5 })
  priority: number | null;

  @ApiProperty({ enum: RestaurantStatus })
  status: RestaurantStatus;

  @ApiProperty({
    type: Number,
    nullable: true,
    description: "Average of this user's visit ratings",
  })
  averageRating: number | null;

  @ApiProperty({ format: 'date-time' })
  createdAt: string;

  static from(
    entry: RestaurantEntry,
    averageRating: number | null,
  ): RestaurantEntryResponseDto {
    const { id, name, location, cuisine } = entry.restaurant;
    return {
      id: entry.id,
      restaurant: { id, name, location, cuisine },
      note: entry.note,
      priority: entry.priority,
      status: entry.status,
      averageRating,
      createdAt: entry.createdAt.toISOString(),
    };
  }
}
