import { Injectable, NotFoundException } from '@nestjs/common';
import { RestaurantsRepository } from './restaurants.repository.js';
import { RestaurantStatus } from './restaurant-status.js';
import { RestaurantEntryResponseDto } from './dto/restaurant-entry-response.dto.js';
import type { CreateRestaurantDto } from './dto/create-restaurant.dto.js';
import type { UpdateRestaurantEntryDto } from './dto/update-restaurant-entry.dto.js';
import type { RestaurantEntry } from './entities/restaurant-entry.entity.js';

@Injectable()
export class RestaurantsService {
  constructor(private readonly repository: RestaurantsRepository) {}

  async create(
    userId: number,
    dto: CreateRestaurantDto,
  ): Promise<RestaurantEntryResponseDto> {
    const restaurant = await this.repository.findOrCreateRestaurant({
      name: dto.name,
      location: dto.location,
      cuisine: dto.cuisine ?? null,
    });
    const entry = await this.repository.createEntry({
      userId,
      restaurantId: restaurant.id,
      note: dto.note ?? null,
      priority: dto.priority ?? null,
      status: dto.status ?? RestaurantStatus.WantToVisit,
    });
    return RestaurantEntryResponseDto.from(entry, null);
  }

  async findAll(userId: number): Promise<RestaurantEntryResponseDto[]> {
    return this.withRatings(userId, await this.repository.findEntries(userId));
  }

  async findWantToVisit(userId: number): Promise<RestaurantEntryResponseDto[]> {
    const entries = await this.repository.findEntries(userId, {
      status: RestaurantStatus.WantToVisit,
      sortByPriority: true,
    });
    return this.withRatings(userId, entries);
  }

  async findOne(
    userId: number,
    id: number,
  ): Promise<RestaurantEntryResponseDto> {
    const entry = await this.repository.findEntry(userId, id);
    if (!entry) throw new NotFoundException('Restaurant entry not found');
    const [response] = await this.withRatings(userId, [entry]);
    return response;
  }

  async update(
    userId: number,
    id: number,
    dto: UpdateRestaurantEntryDto,
  ): Promise<RestaurantEntryResponseDto> {
    const updated = await this.repository.updateEntry(userId, id, dto);
    if (!updated) throw new NotFoundException('Restaurant entry not found');
    return this.findOne(userId, id);
  }

  private async withRatings(
    userId: number,
    entries: RestaurantEntry[],
  ): Promise<RestaurantEntryResponseDto[]> {
    const ratings = await this.repository.averageRatings(
      userId,
      entries.map((entry) => entry.id),
    );
    return entries.map((entry) =>
      RestaurantEntryResponseDto.from(entry, ratings.get(entry.id) ?? null),
    );
  }
}
