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
  ApiOperation,
  ApiParam,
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
  @ApiOperation({
    summary: 'Add a restaurant to your list',
    description:
      'Restaurants are shared between users and identified by name + location. If the restaurant does not exist yet it is created; otherwise the existing one is used and `cuisine` is ignored. The entry on your list holds your own note, priority (1-5, 5 is highest) and status (default `want_to_visit`).',
  })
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
  @ApiOperation({
    summary: 'List all restaurants on your list',
    description:
      '`averageRating` is the average of the ratings you gave in your own visits to that restaurant, rounded to two decimals. Visits without a rating are ignored; it is `null` when there are none.',
  })
  @ApiOkResponse({ type: [RestaurantEntryResponseDto] })
  findAll(
    @CurrentUser() user: PublicUser,
  ): Promise<RestaurantEntryResponseDto[]> {
    return this.restaurants.findAll(user.id);
  }

  @Get('want-to-visit')
  @ApiOperation({
    summary: 'List restaurants you want to visit',
    description:
      'Only entries with status `want_to_visit`, sorted by priority from highest (5) to lowest. Entries without a priority come last.',
  })
  @ApiOkResponse({ type: [RestaurantEntryResponseDto] })
  findWantToVisit(
    @CurrentUser() user: PublicUser,
  ): Promise<RestaurantEntryResponseDto[]> {
    return this.restaurants.findWantToVisit(user.id);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get one restaurant on your list' })
  @ApiParam({
    name: 'id',
    description:
      'Id of the entry on your list (the top-level `id` in responses), not `restaurant.id`',
  })
  @ApiOkResponse({ type: RestaurantEntryResponseDto })
  @ApiNotFoundResponse({
    description: 'No such entry on your list, or it belongs to another user',
  })
  findOne(
    @CurrentUser() user: PublicUser,
    @Param('id', ParseIntPipe) id: number,
  ): Promise<RestaurantEntryResponseDto> {
    return this.restaurants.findOne(user.id, id);
  }

  @Patch(':id')
  @ApiOperation({
    summary: 'Change the status, note or priority of a restaurant on your list',
    description:
      'Only the fields you send are changed. `null` clears the note or priority.',
  })
  @ApiParam({
    name: 'id',
    description:
      'Id of the entry on your list (the top-level `id` in responses), not `restaurant.id`',
  })
  @ApiOkResponse({ type: RestaurantEntryResponseDto })
  @ApiBadRequestResponse({ description: 'Invalid request body' })
  @ApiNotFoundResponse({
    description: 'No such entry on your list, or it belongs to another user',
  })
  update(
    @CurrentUser() user: PublicUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateRestaurantEntryDto,
  ): Promise<RestaurantEntryResponseDto> {
    return this.restaurants.update(user.id, id, body);
  }
}
