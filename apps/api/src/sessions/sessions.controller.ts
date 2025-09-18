import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  UseGuards,
  BadRequestException,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AdminOrHrGuard } from '../auth/admin-or-hr.guard';
import { SessionsService } from './sessions.service';
import { CreateSessionDto } from './dto/create-session.dto';
import { UpdateSessionDto } from './dto/update-session.dto';

@ApiTags('Sessions')
@Controller('events/:eventId/sessions')
export class SessionsController {
  constructor(private readonly sessionsService: SessionsService) {}

  @Get()
  @ApiOperation({ summary: 'List all sessions for a specific event' })
  @ApiParam({
    name: 'eventId',
    description: 'Event ID',
    example: 'cmfb1ohi90000moz7uzdwn7f6',
  })
  @ApiResponse({
    status: 200,
    description: 'List of sessions for the event',
  })
  @ApiResponse({
    status: 404,
    description: 'Event not found',
  })
  async findAllByEventId(@Param('eventId') eventId: string) {
    return this.sessionsService.findAllByEventId(eventId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a specific session by ID within an event' })
  @ApiParam({
    name: 'eventId',
    description: 'Event ID',
    example: 'cmfb1ohi90000moz7uzdwn7f6',
  })
  @ApiParam({
    name: 'id',
    description: 'Session ID',
    example: 'cmfb1ohi90000moz7uzdwn7f7',
  })
  @ApiResponse({
    status: 200,
    description: 'Session details',
  })
  @ApiResponse({
    status: 404,
    description: 'Session not found in the specified event',
  })
  async findOneByIdAndEventId(
    @Param('eventId') eventId: string,
    @Param('id') id: string,
  ) {
    return this.sessionsService.findOneByIdAndEventId(id, eventId);
  }

  @Post()
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, AdminOrHrGuard)
  @ApiOperation({ summary: 'Create a new session for an event' })
  @ApiParam({
    name: 'eventId',
    description: 'Event ID',
    example: 'cmfb1ohi90000moz7uzdwn7f6',
  })
  @ApiResponse({
    status: 201,
    description: 'Session created successfully',
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid session data or end time before start time',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - invalid or missing JWT token',
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - Admin or HR role required',
  })
  async create(
    @Param('eventId') eventId: string,
    @Body() createSessionDto: CreateSessionDto,
  ) {
    // Validate date range
    const startAt = new Date(createSessionDto.startAt);
    const endAt = new Date(createSessionDto.endAt);
    
    if (endAt <= startAt) {
      throw new BadRequestException('End time must be after start time');
    }

    return this.sessionsService.create(eventId, createSessionDto);
  }

  @Patch(':id')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, AdminOrHrGuard)
  @ApiOperation({ summary: 'Update a session' })
  @ApiParam({
    name: 'eventId',
    description: 'Event ID',
    example: 'cmfb1ohi90000moz7uzdwn7f6',
  })
  @ApiParam({
    name: 'id',
    description: 'Session ID',
    example: 'cmfb1ohi90000moz7uzdwn7f7',
  })
  @ApiResponse({
    status: 200,
    description: 'Session updated successfully',
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid session data or end time before start time',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - invalid or missing JWT token',
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - Admin or HR role required',
  })
  @ApiResponse({
    status: 404,
    description: 'Session not found in the specified event',
  })
  async update(
    @Param('eventId') eventId: string,
    @Param('id') id: string,
    @Body() updateSessionDto: UpdateSessionDto,
  ) {
    // Validate date range if both dates are provided
    if (updateSessionDto.startAt && updateSessionDto.endAt) {
      const startAt = new Date(updateSessionDto.startAt);
      const endAt = new Date(updateSessionDto.endAt);
      
      if (endAt <= startAt) {
        throw new BadRequestException('End time must be after start time');
      }
    }

    return this.sessionsService.update(id, eventId, updateSessionDto);
  }

  @Delete(':id')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, AdminOrHrGuard)
  @ApiOperation({ summary: 'Delete a session' })
  @ApiParam({
    name: 'eventId',
    description: 'Event ID',
    example: 'cmfb1ohi90000moz7uzdwn7f6',
  })
  @ApiParam({
    name: 'id',
    description: 'Session ID',
    example: 'cmfb1ohi90000moz7uzdwn7f7',
  })
  @ApiResponse({
    status: 200,
    description: 'Session deleted successfully',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - invalid or missing JWT token',
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - Admin or HR role required',
  })
  @ApiResponse({
    status: 404,
    description: 'Session not found in the specified event',
  })
  async remove(
    @Param('eventId') eventId: string,
    @Param('id') id: string,
  ) {
    return this.sessionsService.remove(id, eventId);
  }
}
