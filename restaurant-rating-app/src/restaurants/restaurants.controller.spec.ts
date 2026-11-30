import { NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { vi } from 'vitest';
import { RestaurantsController } from './restaurants.controller.js';
import { RestaurantsService } from './restaurants.service.js';
import { RestaurantStatus } from './restaurant-status.js';
import type { PublicUser } from '../users/public-user.js';

describe('RestaurantsController', () => {
  const service = {
    create: vi.fn(),
    findAll: vi.fn(),
    findWantToVisit: vi.fn(),
    findOne: vi.fn(),
    update: vi.fn(),
  };
  const user: PublicUser = { id: 1, username: 'lucas', createdAt: new Date() };
  const entry = { id: 10 };
  let controller: RestaurantsController;

  beforeEach(async () => {
    vi.resetAllMocks();
    const moduleRef = await Test.createTestingModule({
      controllers: [RestaurantsController],
      providers: [{ provide: RestaurantsService, useValue: service }],
    }).compile();
    controller = moduleRef.get(RestaurantsController);
  });

  it('POST /restaurants creates an entry for the current user', async () => {
    service.create.mockResolvedValue(entry);
    const body = { name: 'Pizza Roma', location: 'Amsterdam' };

    await expect(controller.create(user, body)).resolves.toBe(entry);
    expect(service.create).toHaveBeenCalledWith(1, body);
  });

  it('GET /restaurants lists the current user’s entries', async () => {
    service.findAll.mockResolvedValue([entry]);

    await expect(controller.findAll(user)).resolves.toEqual([entry]);
    expect(service.findAll).toHaveBeenCalledWith(1);
  });

  it('GET /restaurants/want-to-visit lists want-to-visit entries', async () => {
    service.findWantToVisit.mockResolvedValue([entry]);

    await expect(controller.findWantToVisit(user)).resolves.toEqual([entry]);
    expect(service.findWantToVisit).toHaveBeenCalledWith(1);
  });

  it('GET /restaurants/:id returns one entry', async () => {
    service.findOne.mockResolvedValue(entry);

    await expect(controller.findOne(user, 10)).resolves.toBe(entry);
    expect(service.findOne).toHaveBeenCalledWith(1, 10);
  });

  it('GET /restaurants/:id propagates not found', async () => {
    service.findOne.mockRejectedValue(new NotFoundException());

    await expect(controller.findOne(user, 10)).rejects.toThrow(
      NotFoundException,
    );
  });

  it('PATCH /restaurants/:id updates an entry', async () => {
    service.update.mockResolvedValue(entry);
    const body = { status: RestaurantStatus.DoNotWantToVisit };

    await expect(controller.update(user, 10, body)).resolves.toBe(entry);
    expect(service.update).toHaveBeenCalledWith(1, 10, body);
  });
});
