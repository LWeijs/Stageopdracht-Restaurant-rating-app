import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { VisitsRepository, type VisitChanges } from './visits.repository.js';
import { VisitResponseDto } from './dto/visit-response.dto.js';
import type { CreateVisitDto } from './dto/create-visit.dto.js';
import type { UpdateVisitDto } from './dto/update-visit.dto.js';

@Injectable()
export class VisitsService {
  constructor(private readonly repository: VisitsRepository) {}

  async create(
    userId: number,
    entryId: number,
    dto: CreateVisitDto,
  ): Promise<VisitResponseDto> {
    if (!(await this.repository.entryExists(userId, entryId))) {
      throw new NotFoundException('Restaurant entry not found');
    }
    const visit = await this.repository.create({
      entryId,
      visitedAt:
        dto.visitedAt === undefined ? new Date() : this.pastDate(dto.visitedAt),
      rating: dto.rating ?? null,
      note: dto.note ?? null,
    });
    return VisitResponseDto.from(visit);
  }

  async findAll(userId: number): Promise<VisitResponseDto[]> {
    const visits = await this.repository.findForUser(userId);
    return visits.map((visit) => VisitResponseDto.from(visit));
  }

  async findForEntry(
    userId: number,
    entryId: number,
  ): Promise<VisitResponseDto[]> {
    if (!(await this.repository.entryExists(userId, entryId))) {
      throw new NotFoundException('Restaurant entry not found');
    }
    const visits = await this.repository.findForUser(userId, entryId);
    return visits.map((visit) => VisitResponseDto.from(visit));
  }

  async findOne(userId: number, id: number): Promise<VisitResponseDto> {
    const visit = await this.repository.findOne(userId, id);
    if (!visit) throw new NotFoundException('Visit not found');
    return VisitResponseDto.from(visit);
  }

  async update(
    userId: number,
    id: number,
    dto: UpdateVisitDto,
  ): Promise<VisitResponseDto> {
    const changes: VisitChanges = {};
    if (dto.visitedAt !== undefined)
      changes.visitedAt = this.pastDate(dto.visitedAt);
    if (dto.rating !== undefined) changes.rating = dto.rating;
    if (dto.note !== undefined) changes.note = dto.note;

    if (!(await this.repository.update(userId, id, changes)))
      throw new NotFoundException('Visit not found');
    return this.findOne(userId, id);
  }

  private pastDate(value: string): Date {
    const date = new Date(value);
    if (date.getTime() > Date.now())
      throw new BadRequestException('visitedAt cannot be in the future');
    return date;
  }
}
