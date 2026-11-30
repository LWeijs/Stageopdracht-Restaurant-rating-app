import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsInt,
  IsISO8601,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class CreateVisitDto {
  @ApiPropertyOptional({
    format: 'date-time',
    description: 'Defaults to now; cannot be in the future',
  })
  @IsOptional()
  @IsISO8601({ strict: true })
  visitedAt?: string;

  @ApiPropertyOptional({ minimum: 1, maximum: 5, example: 4 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(5)
  rating?: number;

  @ApiPropertyOptional({ example: 'Great pizza, slow service' })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  note?: string;
}
