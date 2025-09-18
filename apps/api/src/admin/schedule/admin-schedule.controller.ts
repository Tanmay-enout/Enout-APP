import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  UseGuards,
} from '@nestjs/common';
import {
  ApiTags,
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiParam,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard';
import { AdminOrHrGuard } from '../../auth/admin-or-hr.guard';
import { AdminScheduleService } from './admin-schedule.service';
import { CreateEventDto } from './dto/create-event.dto';
import { UpdateEventDto } from './dto/update-event.dto';

@ApiTags('Admin - Schedule Management')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, AdminOrHrGuard)
@Controller('admin/events')
export class AdminScheduleController {
  constructor(private readonly adminScheduleService: AdminScheduleService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new event' })
  @ApiResponse({
    status: 201,
    description: 'Event created successfully',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - invalid or missing JWT token',
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - Admin or HR role required',
  })
  async createEvent(@Body() createEventDto: CreateEventDto) {
    return this.adminScheduleService.createEvent(createEventDto);
  }

  @Get()
  @ApiOperation({ summary: 'List all events (admin view with attendee details)' })
  @ApiResponse({
    status: 200,
    description: 'List of events with attendee information',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - invalid or missing JWT token',
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - Admin or HR role required',
  })
  async listEvents() {
    return this.adminScheduleService.listEvents();
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update an event' })
  @ApiParam({
    name: 'id',
    description: 'Event ID',
    example: 'cmfb1ohi90000moz7uzdwn7f6',
  })
  @ApiResponse({
    status: 200,
    description: 'Event updated successfully',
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
    description: 'Event not found',
  })
  async updateEvent(
    @Param('id') id: string,
    @Body() updateEventDto: UpdateEventDto,
  ) {
    return this.adminScheduleService.updateEvent(id, updateEventDto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete an event' })
  @ApiParam({
    name: 'id',
    description: 'Event ID',
    example: 'cmfb1ohi90000moz7uzdwn7f6',
  })
  @ApiResponse({
    status: 200,
    description: 'Event deleted successfully',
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
    description: 'Event not found',
  })
  async deleteEvent(@Param('id') id: string) {
    return this.adminScheduleService.deleteEvent(id);
  }
}
