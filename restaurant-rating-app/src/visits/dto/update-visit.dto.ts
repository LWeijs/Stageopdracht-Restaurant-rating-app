import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsInt,
  IsISO8601,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';

export class UpdateVisitDto {
  @ApiPropertyOptional({
    format: 'date-time',
    description: 'Cannot be in the future',
  })
  @ValidateIf((_, value) => value !== undefined)
  @IsISO8601({ strict: true })
  visitedAt?: string;

  @ApiPropertyOptional({
    type: Number,
    nullable: true,
    minimum: 1,
    maximum: 5,
    description: 'null clears the rating',
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(5)
  rating?: number | null;

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    description: 'null clears the note',
  })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  note?: string | null;
}
