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
  @ApiCreatedResponse({ type: VisitResponseDto })
  @ApiBadRequestResponse({
    description: 'Invalid request body or a visit in the future',
  })
  @ApiNotFoundResponse({ description: 'No such entry on your list' })
  create(
    @CurrentUser() user: PublicUser,
    @Param('entryId', ParseIntPipe) entryId: number,
    @Body() body: CreateVisitDto,
  ): Promise<VisitResponseDto> {
    return this.visits.create(user.id, entryId, body);
  }

  @Get('restaurants/:entryId/visits')
  @ApiOkResponse({ type: [VisitResponseDto], description: 'Most recent first' })
  @ApiNotFoundResponse({ description: 'No such entry on your list' })
  findForEntry(
    @CurrentUser() user: PublicUser,
    @Param('entryId', ParseIntPipe) entryId: number,
  ): Promise<VisitResponseDto[]> {
    return this.visits.findForEntry(user.id, entryId);
  }

  @Get('visits')
  @ApiOkResponse({ type: [VisitResponseDto], description: 'Most recent first' })
  findAll(@CurrentUser() user: PublicUser): Promise<VisitResponseDto[]> {
    return this.visits.findAll(user.id);
  }

  @Get('visits/:id')
  @ApiOkResponse({ type: VisitResponseDto })
  @ApiNotFoundResponse({ description: 'No such visit' })
  findOne(
    @CurrentUser() user: PublicUser,
    @Param('id', ParseIntPipe) id: number,
  ): Promise<VisitResponseDto> {
    return this.visits.findOne(user.id, id);
  }

  @Patch('visits/:id')
  @ApiOkResponse({ type: VisitResponseDto })
  @ApiBadRequestResponse({
    description: 'Invalid request body or a visit in the future',
  })
  @ApiNotFoundResponse({ description: 'No such visit' })
  update(
    @CurrentUser() user: PublicUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateVisitDto,
  ): Promise<VisitResponseDto> {
    return this.visits.update(user.id, id, body);
  }
}
