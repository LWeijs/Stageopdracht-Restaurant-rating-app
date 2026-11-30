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
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { VisitsService } from './visits.service.js';
import { CreateVisitDto } from './dto/create-visit.dto.js';
import { UpdateVisitDto } from './dto/update-visit.dto.js';
import { VisitResponseDto } from './dto/visit-response.dto.js';
import type { PublicUser } from '../users/public-user.js';

@ApiTags('visits')
@ApiBearerAuth()
@ApiUnauthorizedResponse({ description: 'Missing, invalid or expired token' })
@Controller()
export class VisitsController {
  constructor(private readonly visits: VisitsService) {}

  @Post('restaurants/:entryId/visits')
  @ApiOperation({
    summary: 'Log a visit to a restaurant on your list',
    description:
      'The restaurant must be on your list first. A review is optional: `rating` (1-5) and `note` can be left out and added later with PATCH /visits/{id}. `visitedAt` defaults to now and cannot be in the future.',
  })
  @ApiParam({
    name: 'entryId',
    description:
      'Id of the entry on your list (the top-level `id` from /restaurants), not `restaurant.id`',
  })
  @ApiCreatedResponse({ type: VisitResponseDto })
  @ApiBadRequestResponse({
    description: 'Invalid request body or a visit in the future',
  })
  @ApiNotFoundResponse({
    description: 'No such entry on your list, or it belongs to another user',
  })
  create(
    @CurrentUser() user: PublicUser,
    @Param('entryId', ParseIntPipe) entryId: number,
    @Body() body: CreateVisitDto,
  ): Promise<VisitResponseDto> {
    return this.visits.create(user.id, entryId, body);
  }

  @Get('restaurants/:entryId/visits')
  @ApiOperation({
    summary: 'List your visits to one restaurant',
    description: 'Most recent visit first.',
  })
  @ApiParam({
    name: 'entryId',
    description:
      'Id of the entry on your list (the top-level `id` from /restaurants), not `restaurant.id`',
  })
  @ApiOkResponse({ type: [VisitResponseDto] })
  @ApiNotFoundResponse({
    description: 'No such entry on your list, or it belongs to another user',
  })
  findForEntry(
    @CurrentUser() user: PublicUser,
    @Param('entryId', ParseIntPipe) entryId: number,
  ): Promise<VisitResponseDto[]> {
    return this.visits.findForEntry(user.id, entryId);
  }

  @Get('visits')
  @ApiOperation({
    summary: 'List all your visits',
    description:
      'Every visit with its rating, note and restaurant, most recent visit first.',
  })
  @ApiOkResponse({ type: [VisitResponseDto] })
  findAll(@CurrentUser() user: PublicUser): Promise<VisitResponseDto[]> {
    return this.visits.findAll(user.id);
  }

  @Get('visits/:id')
  @ApiOperation({ summary: 'Get one visit' })
  @ApiParam({ name: 'id', description: 'Id of the visit' })
  @ApiOkResponse({ type: VisitResponseDto })
  @ApiNotFoundResponse({
    description: 'No such visit, or it belongs to another user',
  })
  findOne(
    @CurrentUser() user: PublicUser,
    @Param('id', ParseIntPipe) id: number,
  ): Promise<VisitResponseDto> {
    return this.visits.findOne(user.id, id);
  }

  @Patch('visits/:id')
  @ApiOperation({
    summary: 'Change a visit or add a review afterwards',
    description:
      'Only the fields you send are changed. `null` clears the rating or note. `visitedAt` cannot be in the future.',
  })
  @ApiParam({ name: 'id', description: 'Id of the visit' })
  @ApiOkResponse({ type: VisitResponseDto })
  @ApiBadRequestResponse({
    description: 'Invalid request body or a visit in the future',
  })
  @ApiNotFoundResponse({
    description: 'No such visit, or it belongs to another user',
  })
  update(
    @CurrentUser() user: PublicUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateVisitDto,
  ): Promise<VisitResponseDto> {
    return this.visits.update(user.id, id, body);
  }
}
