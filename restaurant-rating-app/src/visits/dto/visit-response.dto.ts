import { ApiProperty } from '@nestjs/swagger';
import { RestaurantResponseDto } from '../../restaurants/dto/restaurant-entry-response.dto.js';
import type { Visit } from '../visit.entity.js';

export class VisitResponseDto {
  @ApiProperty({ example: 20 })
  id: number;

  @ApiProperty({
    example: 10,
    description: 'The restaurant entry this visit belongs to',
  })
  entryId: number;

  @ApiProperty({ type: RestaurantResponseDto })
  restaurant: RestaurantResponseDto;

  @ApiProperty({ format: 'date-time' })
  visitedAt: string;

  @ApiProperty({ type: Number, nullable: true, minimum: 1, maximum: 5 })
  rating: number | null;

  @ApiProperty({ type: String, nullable: true })
  note: string | null;

  @ApiProperty({ format: 'date-time' })
  createdAt: string;

  static from(visit: Visit): VisitResponseDto {
    const { id, name, location, cuisine } = visit.entry.restaurant;
    return {
      id: visit.id,
      entryId: visit.entryId,
      restaurant: { id, name, location, cuisine },
      visitedAt: visit.visitedAt.toISOString(),
      rating: visit.rating,
      note: visit.note,
      createdAt: visit.createdAt.toISOString(),
    };
  }
}
