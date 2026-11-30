import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { RestaurantEntry } from '../restaurants/entities/restaurant-entry.entity.js';
import { Visit } from './visit.entity.js';

export interface NewVisit {
  entryId: number;
  visitedAt: Date;
  rating: number | null;
  note: string | null;
}

export type VisitChanges = Partial<
  Pick<Visit, 'visitedAt' | 'rating' | 'note'>
>;

const WITH_RESTAURANT = { entry: { restaurant: true } } as const;

@Injectable()
export class VisitsRepository {
  constructor(
    @InjectRepository(Visit) private readonly visits: Repository<Visit>,
    @InjectRepository(RestaurantEntry)
    private readonly entries: Repository<RestaurantEntry>,
  ) {}

  entryExists(userId: number, entryId: number): Promise<boolean> {
    return this.entries.existsBy({ id: entryId, userId });
  }

  async create(data: NewVisit): Promise<Visit> {
    const { id } = await this.visits.save(this.visits.create(data));
    return this.visits.findOneOrFail({
      where: { id },
      relations: WITH_RESTAURANT,
    });
  }

  findForUser(userId: number, entryId?: number): Promise<Visit[]> {
    return this.visits.find({
      where:
        entryId === undefined
          ? { entry: { userId } }
          : { entryId, entry: { userId } },
      relations: WITH_RESTAURANT,
      order: { visitedAt: 'DESC', id: 'DESC' },
    });
  }

  findOne(userId: number, id: number): Promise<Visit | null> {
    return this.visits.findOne({
      where: { id, entry: { userId } },
      relations: WITH_RESTAURANT,
    });
  }

  async update(
    userId: number,
    id: number,
    changes: VisitChanges,
  ): Promise<boolean> {
    if (Object.keys(changes).length === 0)
      return this.visits.existsBy({ id, entry: { userId } });
    const result = await this.visits
      .createQueryBuilder()
      .update()
      .set(changes)
      .where('id = :id', { id })
      .andWhere(
        'entry_id IN (SELECT id FROM restaurant_entries WHERE user_id = :userId)',
        { userId },
      )
      .execute();
    return (result.affected ?? 0) > 0;
  }
}
