import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';
import { RestaurantStatus } from '../restaurant-status.js';

export class UpdateRestaurantEntryDto {
  @ApiPropertyOptional({ enum: RestaurantStatus })
  @ValidateIf((_, value) => value !== undefined)
  @IsEnum(RestaurantStatus)
  status?: RestaurantStatus;

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    description: 'null clears the note',
  })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  note?: string | null;

  @ApiPropertyOptional({
    type: Number,
    nullable: true,
    minimum: 1,
    maximum: 5,
    description: 'null clears the priority',
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(5)
  priority?: number | null;
}
