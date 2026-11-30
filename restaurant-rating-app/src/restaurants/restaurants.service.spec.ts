import { NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { vi } from 'vitest';
import { RestaurantsService } from './restaurants.service.js';
import { RestaurantsRepository } from './restaurants.repository.js';
import { RestaurantStatus } from './restaurant-status.js';
import type { Restaurant } from './entities/restaurant.entity.js';
import type { RestaurantEntry } from './entities/restaurant-entry.entity.js';

describe('RestaurantsService', () => {
  const repository = {
    findOrCreateRestaurant: vi.fn(),
    createEntry: vi.fn(),
    findEntries: vi.fn(),
    findEntry: vi.fn(),
    updateEntry: vi.fn(),
    averageRatings: vi.fn(),
  };
  let service: RestaurantsService;

  const restaurant: Restaurant = {
    id: 3,
    name: 'Pizza Roma',
    location: 'Amsterdam',
    cuisine: 'Italian',
  };
  const makeEntry = (id: number): RestaurantEntry => ({
    id,
    userId: 1,
    restaurantId: 3,
    restaurant,
    note: null,
    priority: 2,
    status: RestaurantStatus.WantToVisit,
    createdAt: new Date('2026-01-01T00:00:00Z'),
  });
  const entry = makeEntry(10);
  const response = {
    id: 10,
    restaurant: {
      id: 3,
      name: 'Pizza Roma',
      location: 'Amsterdam',
      cuisine: 'Italian',
    },
    note: null,
    priority: 2,
    status: 'want_to_visit',
    averageRating: null,
    createdAt: '2026-01-01T00:00:00.000Z',
  };

  beforeEach(async () => {
    vi.resetAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        RestaurantsService,
        { provide: RestaurantsRepository, useValue: repository },
      ],
    }).compile();
    service = moduleRef.get(RestaurantsService);
  });

  describe('create', () => {
    it('finds or creates the restaurant, then creates the entry with defaults', async () => {
      repository.findOrCreateRestaurant.mockResolvedValue(restaurant);
      repository.createEntry.mockResolvedValue(entry);

      await expect(
        service.create(1, {
          name: 'Pizza Roma',
          location: 'Amsterdam',
          cuisine: 'Italian',
        }),
      ).resolves.toEqual(response);
      expect(repository.findOrCreateRestaurant).toHaveBeenCalledWith({
        name: 'Pizza Roma',
        location: 'Amsterdam',
        cuisine: 'Italian',
      });
      expect(repository.createEntry).toHaveBeenCalledWith({
        userId: 1,
        restaurantId: 3,
        note: null,
        priority: null,
        status: RestaurantStatus.WantToVisit,
      });
    });

    it('passes note, priority and status through', async () => {
      repository.findOrCreateRestaurant.mockResolvedValue(restaurant);
      repository.createEntry.mockResolvedValue(entry);

      await service.create(1, {
        name: 'Pizza Roma',
        location: 'Amsterdam',
        note: 'Try the calzone',
        priority: 5,
        status: RestaurantStatus.WantToVisitAgain,
      });

      expect(repository.findOrCreateRestaurant).toHaveBeenCalledWith({
        name: 'Pizza Roma',
        location: 'Amsterdam',
        cuisine: null,
      });
      expect(repository.createEntry).toHaveBeenCalledWith({
        userId: 1,
        restaurantId: 3,
        note: 'Try the calzone',
        priority: 5,
        status: RestaurantStatus.WantToVisitAgain,
      });
    });
  });

  describe('create', () => {
    it('does not look up ratings for a brand-new entry', async () => {
      repository.findOrCreateRestaurant.mockResolvedValue(restaurant);
      repository.createEntry.mockResolvedValue(entry);

      await service.create(1, { name: 'Pizza Roma', location: 'Amsterdam' });

      expect(repository.averageRatings).not.toHaveBeenCalled();
    });
  });

  describe('findAll', () => {
    it('returns all the user’s entries', async () => {
      repository.findEntries.mockResolvedValue([entry]);
      repository.averageRatings.mockResolvedValue(new Map());

      await expect(service.findAll(1)).resolves.toEqual([response]);
      expect(repository.findEntries).toHaveBeenCalledWith(1);
    });

    it('adds the average rating of each entry', async () => {
      const other = makeEntry(11);
      repository.findEntries.mockResolvedValue([entry, other]);
      repository.averageRatings.mockResolvedValue(new Map([[11, 4.5]]));

      const result = await service.findAll(1);

      expect(repository.averageRatings).toHaveBeenCalledWith(1, [10, 11]);
      expect(result.map((e) => e.averageRating)).toEqual([null, 4.5]);
    });
  });

  describe('findWantToVisit', () => {
    it('asks for want-to-visit entries sorted by priority', async () => {
      repository.findEntries.mockResolvedValue([entry]);
      repository.averageRatings.mockResolvedValue(new Map());

      await expect(service.findWantToVisit(1)).resolves.toEqual([response]);
      expect(repository.findEntries).toHaveBeenCalledWith(1, {
        status: RestaurantStatus.WantToVisit,
        sortByPriority: true,
      });
    });
  });

  describe('findOne', () => {
    it('returns the entry with its average rating', async () => {
      repository.findEntry.mockResolvedValue(entry);
      repository.averageRatings.mockResolvedValue(new Map([[10, 3]]));

      await expect(service.findOne(1, 10)).resolves.toEqual({
        ...response,
        averageRating: 3,
      });
      expect(repository.findEntry).toHaveBeenCalledWith(1, 10);
      expect(repository.averageRatings).toHaveBeenCalledWith(1, [10]);
    });

    it('throws 404 when the entry is not the user’s', async () => {
      repository.findEntry.mockResolvedValue(null);

      await expect(service.findOne(1, 10)).rejects.toThrow(NotFoundException);
    });
  });

  describe('update', () => {
    it('updates the entry and returns it', async () => {
      repository.updateEntry.mockResolvedValue(true);
      repository.findEntry.mockResolvedValue(entry);
      repository.averageRatings.mockResolvedValue(new Map());

      await expect(service.update(1, 10, { note: 'Changed' })).resolves.toEqual(
        response,
      );
      expect(repository.updateEntry).toHaveBeenCalledWith(1, 10, {
        note: 'Changed',
      });
    });

    it('throws 404 when nothing was updated', async () => {
      repository.updateEntry.mockResolvedValue(false);

      await expect(service.update(1, 10, { note: 'Changed' })).rejects.toThrow(
        NotFoundException,
      );
      expect(repository.findEntry).not.toHaveBeenCalled();
    });
  });
});
