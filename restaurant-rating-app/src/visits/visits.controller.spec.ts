import { NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { vi } from 'vitest';
import { VisitsController } from './visits.controller.js';
import { VisitsService } from './visits.service.js';
import type { PublicUser } from '../users/public-user.js';

describe('VisitsController', () => {
  const service = {
    create: vi.fn(),
    findAll: vi.fn(),
    findForEntry: vi.fn(),
    findOne: vi.fn(),
    update: vi.fn(),
  };
  const user: PublicUser = { id: 1, username: 'lucas', createdAt: new Date() };
  const visit = { id: 20 };
  let controller: VisitsController;

  beforeEach(async () => {
    vi.resetAllMocks();
    const moduleRef = await Test.createTestingModule({
      controllers: [VisitsController],
      providers: [{ provide: VisitsService, useValue: service }],
    }).compile();
    controller = moduleRef.get(VisitsController);
  });

  it('POST /restaurants/:entryId/visits creates a visit for the current user', async () => {
    service.create.mockResolvedValue(visit);
    const body = { rating: 4 };

    await expect(controller.create(user, 10, body)).resolves.toBe(visit);
    expect(service.create).toHaveBeenCalledWith(1, 10, body);
  });

  it('POST /restaurants/:entryId/visits propagates a missing entry', async () => {
    service.create.mockRejectedValue(new NotFoundException());

    await expect(controller.create(user, 10, {})).rejects.toThrow(
      NotFoundException,
    );
  });

  it('GET /visits lists the current user’s visits', async () => {
    service.findAll.mockResolvedValue([visit]);

    await expect(controller.findAll(user)).resolves.toEqual([visit]);
    expect(service.findAll).toHaveBeenCalledWith(1);
  });

  it('GET /restaurants/:entryId/visits lists the visits of one entry', async () => {
    service.findForEntry.mockResolvedValue([visit]);

    await expect(controller.findForEntry(user, 10)).resolves.toEqual([visit]);
    expect(service.findForEntry).toHaveBeenCalledWith(1, 10);
  });

  it('GET /visits/:id returns one visit', async () => {
    service.findOne.mockResolvedValue(visit);

    await expect(controller.findOne(user, 20)).resolves.toBe(visit);
    expect(service.findOne).toHaveBeenCalledWith(1, 20);
  });

  it('PATCH /visits/:id updates a visit', async () => {
    service.update.mockResolvedValue(visit);
    const body = { rating: 5, note: 'Better this time' };

    await expect(controller.update(user, 20, body)).resolves.toBe(visit);
    expect(service.update).toHaveBeenCalledWith(1, 20, body);
  });
});
