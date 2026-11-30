import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
} from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { RestaurantsService } from './restaurants.service.js';
import { CreateRestaurantDto } from './dto/create-restaurant.dto.js';
import { UpdateRestaurantEntryDto } from './dto/update-restaurant-entry.dto.js';
import { RestaurantEntryResponseDto } from './dto/restaurant-entry-response.dto.js';
import type { PublicUser } from '../users/public-user.js';

@ApiTags('restaurants')
@ApiBearerAuth()
@ApiUnauthorizedResponse({ description: 'Missing, invalid or expired token' })
@Controller('restaurants')
export class RestaurantsController {
  constructor(private readonly restaurants: RestaurantsService) {}

  @Post()
  @ApiCreatedResponse({ type: RestaurantEntryResponseDto })
  @ApiBadRequestResponse({ description: 'Invalid request body' })
  @ApiConflictResponse({
    description: 'The restaurant is already on your list',
  })
  create(
    @CurrentUser() user: PublicUser,
    @Body() body: CreateRestaurantDto,
  ): Promise<RestaurantEntryResponseDto> {
    return this.restaurants.create(user.id, body);
  }

  @Get()
  @ApiOkResponse({ type: [RestaurantEntryResponseDto] })
  findAll(
    @CurrentUser() user: PublicUser,
  ): Promise<RestaurantEntryResponseDto[]> {
    return this.restaurants.findAll(user.id);
  }

  @Get('want-to-visit')
  @ApiOkResponse({
    type: [RestaurantEntryResponseDto],
    description: 'Sorted by priority, highest first',
  })
  findWantToVisit(
    @CurrentUser() user: PublicUser,
  ): Promise<RestaurantEntryResponseDto[]> {
    return this.restaurants.findWantToVisit(user.id);
  }

  @Get(':id')
  @ApiOkResponse({ type: RestaurantEntryResponseDto })
  @ApiNotFoundResponse({ description: 'No such entry on your list' })
  findOne(
    @CurrentUser() user: PublicUser,
    @Param('id', ParseIntPipe) id: number,
  ): Promise<RestaurantEntryResponseDto> {
    return this.restaurants.findOne(user.id, id);
  }

  @Patch(':id')
  @ApiOkResponse({ type: RestaurantEntryResponseDto })
  @ApiBadRequestResponse({ description: 'Invalid request body' })
  @ApiNotFoundResponse({ description: 'No such entry on your list' })
  update(
    @CurrentUser() user: PublicUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateRestaurantEntryDto,
  ): Promise<RestaurantEntryResponseDto> {
    return this.restaurants.update(user.id, id, body);
  }
}
