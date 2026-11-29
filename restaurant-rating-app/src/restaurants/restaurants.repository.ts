import { ConflictException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository, type FindOptionsOrder } from 'typeorm';
import { Restaurant } from './entities/restaurant.entity.js';
import { RestaurantEntry } from './entities/restaurant-entry.entity.js';
import type { RestaurantStatus } from './restaurant-status.js';

export interface NewRestaurant {
  name: string;
  location: string;
  cuisine: string | null;
}

export interface NewRestaurantEntry {
  userId: number;
  restaurantId: number;
  note: string | null;
  priority: number | null;
  status: RestaurantStatus;
}

export type RestaurantEntryChanges = Partial<Pick<RestaurantEntry, 'note' | 'priority' | 'status'>>;

export interface FindEntriesOptions {
  status?: RestaurantStatus;
  sortByPriority?: boolean;
}

const isUniqueViolation = (error: unknown): boolean =>
  error instanceof QueryFailedError &&
  (error.driverError as { code?: string } | undefined)?.code === 'SQLITE_CONSTRAINT_UNIQUE';

@Injectable()
export class RestaurantsRepository {
  constructor(
    @InjectRepository(Restaurant) private readonly restaurants: Repository<Restaurant>,
    @InjectRepository(RestaurantEntry) private readonly entries: Repository<RestaurantEntry>,
  ) {}

  async findOrCreateRestaurant({ name, location, cuisine }: NewRestaurant): Promise<Restaurant> {
    const existing = await this.restaurants.findOneBy({ name, location });
    if (existing) return existing;
    try {
      return await this.restaurants.save(this.restaurants.create({ name, location, cuisine }));
    } catch (error) {
      if (!isUniqueViolation(error)) throw error;
      return this.restaurants.findOneByOrFail({ name, location });
    }
  }

  async createEntry(data: NewRestaurantEntry): Promise<RestaurantEntry> {
    let id: number;
    try {
      ({ id } = await this.entries.save(this.entries.create(data)));
    } catch (error) {
      if (isUniqueViolation(error)) throw new ConflictException('This restaurant is already on your list');
      throw error;
    }
    return this.entries.findOneOrFail({ where: { id }, relations: { restaurant: true } });
  }

  findEntries(userId: number, { status, sortByPriority = false }: FindEntriesOptions = {}): Promise<RestaurantEntry[]> {
    const order: FindOptionsOrder<RestaurantEntry> = sortByPriority
      ? { priority: { direction: 'DESC', nulls: 'LAST' }, id: 'ASC' }
      : { id: 'ASC' };
    return this.entries.find({
      where: status ? { userId, status } : { userId },
      relations: { restaurant: true },
      order,
    });
  }

  findEntry(userId: number, id: number): Promise<RestaurantEntry | null> {
    return this.entries.findOne({ where: { id, userId }, relations: { restaurant: true } });
  }

  async updateEntry(userId: number, id: number, changes: RestaurantEntryChanges): Promise<boolean> {
    if (Object.keys(changes).length === 0) return this.entries.existsBy({ id, userId });
    const result = await this.entries.update({ id, userId }, changes);
    return (result.affected ?? 0) > 0;
  }
}
