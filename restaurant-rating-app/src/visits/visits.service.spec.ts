import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { vi } from 'vitest';
import { VisitsService } from './visits.service.js';
import { VisitsRepository } from './visits.repository.js';
import { RestaurantStatus } from '../restaurants/restaurant-status.js';
import type { Visit } from './visit.entity.js';

describe('VisitsService', () => {
  const repository = {
    entryExists: vi.fn(),
    create: vi.fn(),
    findForUser: vi.fn(),
    findOne: vi.fn(),
    update: vi.fn(),
  };
  let service: VisitsService;

  const visit: Visit = {
    id: 20,
    entryId: 10,
    entry: {
      id: 10,
      userId: 1,
      restaurantId: 3,
      restaurant: {
        id: 3,
        name: 'Pizza Roma',
        location: 'Amsterdam',
        cuisine: 'Italian',
      },
      note: null,
      priority: null,
      status: RestaurantStatus.WantToVisitAgain,
      createdAt: new Date('2026-01-01T00:00:00Z'),
    },
    visitedAt: new Date('2026-02-01T19:00:00Z'),
    rating: 4,
    note: 'Great pizza',
    createdAt: new Date('2026-02-02T08:00:00Z'),
  };
  const response = {
    id: 20,
    entryId: 10,
    restaurant: {
      id: 3,
      name: 'Pizza Roma',
      location: 'Amsterdam',
      cuisine: 'Italian',
    },
    visitedAt: '2026-02-01T19:00:00.000Z',
    rating: 4,
    note: 'Great pizza',
    createdAt: '2026-02-02T08:00:00.000Z',
  };

  beforeEach(async () => {
    vi.resetAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        VisitsService,
        { provide: VisitsRepository, useValue: repository },
      ],
    }).compile();
    service = moduleRef.get(VisitsService);
  });

  describe('create', () => {
    it('creates a visit with a review on the user’s entry', async () => {
      repository.entryExists.mockResolvedValue(true);
      repository.create.mockResolvedValue(visit);

      await expect(
        service.create(1, 10, {
          visitedAt: '2026-02-01T19:00:00.000Z',
          rating: 4,
          note: 'Great pizza',
        }),
      ).resolves.toEqual(response);
      expect(repository.entryExists).toHaveBeenCalledWith(1, 10);
      expect(repository.create).toHaveBeenCalledWith({
        entryId: 10,
        visitedAt: new Date('2026-02-01T19:00:00.000Z'),
        rating: 4,
        note: 'Great pizza',
      });
    });

    it('defaults visitedAt to now and the review to empty', async () => {
      repository.entryExists.mockResolvedValue(true);
      repository.create.mockResolvedValue(visit);
      const before = Date.now();

      await service.create(1, 10, {});

      const data = repository.create.mock.calls[0][0] as {
        visitedAt: Date;
        rating: null;
        note: null;
      };
      expect(data.visitedAt.getTime()).toBeGreaterThanOrEqual(before);
      expect(data.visitedAt.getTime()).toBeLessThanOrEqual(Date.now());
      expect(data).toMatchObject({ entryId: 10, rating: null, note: null });
    });

    it('throws 404 when the entry is not the user’s', async () => {
      repository.entryExists.mockResolvedValue(false);

      await expect(service.create(1, 10, {})).rejects.toThrow(
        NotFoundException,
      );
      expect(repository.create).not.toHaveBeenCalled();
    });

    it('throws 400 for a visit in the future', async () => {
      repository.entryExists.mockResolvedValue(true);

      await expect(
        service.create(1, 10, { visitedAt: '2999-01-01T00:00:00.000Z' }),
      ).rejects.toThrow(BadRequestException);
      expect(repository.create).not.toHaveBeenCalled();
    });
  });

  describe('findAll', () => {
    it('returns all the user’s visits', async () => {
      repository.findForUser.mockResolvedValue([visit]);

      await expect(service.findAll(1)).resolves.toEqual([response]);
      expect(repository.findForUser).toHaveBeenCalledWith(1);
    });
  });

  describe('findForEntry', () => {
    it('returns the visits of one entry', async () => {
      repository.entryExists.mockResolvedValue(true);
      repository.findForUser.mockResolvedValue([visit]);

      await expect(service.findForEntry(1, 10)).resolves.toEqual([response]);
      expect(repository.findForUser).toHaveBeenCalledWith(1, 10);
    });

    it('throws 404 when the entry is not the user’s', async () => {
      repository.entryExists.mockResolvedValue(false);

      await expect(service.findForEntry(1, 10)).rejects.toThrow(
        NotFoundException,
      );
      expect(repository.findForUser).not.toHaveBeenCalled();
    });
  });

  describe('findOne', () => {
    it('returns the visit', async () => {
      repository.findOne.mockResolvedValue(visit);

      await expect(service.findOne(1, 20)).resolves.toEqual(response);
      expect(repository.findOne).toHaveBeenCalledWith(1, 20);
    });

    it('throws 404 when the visit is not the user’s', async () => {
      repository.findOne.mockResolvedValue(null);

      await expect(service.findOne(1, 20)).rejects.toThrow(NotFoundException);
    });
  });

  describe('update', () => {
    it('updates the given fields and returns the visit', async () => {
      repository.update.mockResolvedValue(true);
      repository.findOne.mockResolvedValue(visit);

      await expect(
        service.update(1, 20, {
          visitedAt: '2026-02-01T19:00:00.000Z',
          rating: null,
          note: 'Changed',
        }),
      ).resolves.toEqual(response);
      expect(repository.update).toHaveBeenCalledWith(1, 20, {
        visitedAt: new Date('2026-02-01T19:00:00.000Z'),
        rating: null,
        note: 'Changed',
      });
    });

    it('leaves out fields that were not sent', async () => {
      repository.update.mockResolvedValue(true);
      repository.findOne.mockResolvedValue(visit);

      await service.update(1, 20, { rating: 5 });

      expect(repository.update).toHaveBeenCalledWith(1, 20, { rating: 5 });
    });

    it('throws 404 when nothing was updated', async () => {
      repository.update.mockResolvedValue(false);

      await expect(service.update(1, 20, { rating: 5 })).rejects.toThrow(
        NotFoundException,
      );
      expect(repository.findOne).not.toHaveBeenCalled();
    });

    it('throws 400 for a visit in the future', async () => {
      await expect(
        service.update(1, 20, { visitedAt: '2999-01-01T00:00:00.000Z' }),
      ).rejects.toThrow(BadRequestException);
      expect(repository.update).not.toHaveBeenCalled();
    });
  });
});
