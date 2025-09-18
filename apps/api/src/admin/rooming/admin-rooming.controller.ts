import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiTags,
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiQuery,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard';
import { AdminOrHrGuard } from '../../auth/admin-or-hr.guard';
import { AdminRoomingService } from './admin-rooming.service';
import { 
  CreateRoomDto,
  CreateRoomsDto,
  UpdateRoomDto,
  RoomAssignmentDto,
  BulkAssignDto,
  PaginationQueryDto,
  RoomWithAssignmentsDto,
  UnassignedAttendeeDto
} from './dto/room.dto';

@ApiTags('Admin - Rooming Plan')
@ApiBearerAuth()
// @UseGuards(JwtAuthGuard, AdminOrHrGuard) // Temporarily disabled for development
@Controller('admin/rooming')
export class AdminRoomingController {
  constructor(private readonly adminRoomingService: AdminRoomingService) {}

  // Event-based room management
  @Get('events/:eventId/rooms')
  @ApiOperation({ summary: 'List rooms for an event with assignment counts' })
  @ApiParam({
    name: 'eventId',
    description: 'Event ID',
    example: 'cmfb1ohi90000moz7uzdwn7f6',
  })
  @ApiQuery({
    name: 'page',
    required: false,
    description: 'Page number (1-based)',
    example: 1,
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    description: 'Number of items per page',
    example: 10,
  })
  @ApiQuery({
    name: 'search',
    required: false,
    description: 'Search term for filtering rooms',
    example: 'Suite',
  })
  @ApiResponse({
    status: 200,
    description: 'List of rooms with assignment details and pagination',
  })
  @ApiResponse({
    status: 404,
    description: 'Event not found',
  })
  async listRoomsForEvent(
    @Param('eventId') eventId: string,
    @Query() pagination: PaginationQueryDto,
  ) {
    return this.adminRoomingService.listRoomsForEvent(eventId, pagination);
  }

  @Post('events/:eventId/rooms')
  @ApiOperation({ summary: 'Create a new room for an event' })
  @ApiParam({
    name: 'eventId',
    description: 'Event ID',
    example: 'cmfb1ohi90000moz7uzdwn7f6',
  })
  @ApiResponse({
    status: 201,
    description: 'Room created successfully',
  })
  @ApiResponse({
    status: 404,
    description: 'Event not found',
  })
  async createRoom(
    @Param('eventId') eventId: string,
    @Body() createRoomDto: Omit<CreateRoomDto, 'eventId'>,
  ) {
    return this.adminRoomingService.createRoom({
      ...createRoomDto,
      eventId,
    });
  }

  @Get('events/:eventId/attendees/unassigned')
  @ApiOperation({ summary: 'List unassigned attendees for an event' })
  @ApiParam({
    name: 'eventId',
    description: 'Event ID',
    example: 'cmfb1ohi90000moz7uzdwn7f6',
  })
  @ApiQuery({
    name: 'page',
    required: false,
    description: 'Page number (1-based)',
    example: 1,
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    description: 'Number of items per page',
    example: 10,
  })
  @ApiQuery({
    name: 'search',
    required: false,
    description: 'Search term for filtering attendees',
    example: 'John',
  })
  @ApiResponse({
    status: 200,
    description: 'List of unassigned attendees with pagination',
  })
  @ApiResponse({
    status: 404,
    description: 'Event not found',
  })
  async listUnassignedAttendees(
    @Param('eventId') eventId: string,
    @Query() pagination: PaginationQueryDto,
  ) {
    return this.adminRoomingService.listUnassignedAttendees(eventId, pagination);
  }

  // Room management
  @Get('rooms/:roomId')
  @ApiOperation({ summary: 'Get room detail with assigned attendees' })
  @ApiParam({
    name: 'roomId',
    description: 'Room ID',
    example: 'cmfb1ohif0001moz71dnsnqy6',
  })
  @ApiQuery({
    name: 'page',
    required: false,
    description: 'Page number for assigned attendees (1-based)',
    example: 1,
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    description: 'Number of attendees per page',
    example: 10,
  })
  @ApiQuery({
    name: 'search',
    required: false,
    description: 'Search term for filtering assigned attendees',
    example: 'John',
  })
  @ApiResponse({
    status: 200,
    description: 'Room details with assigned attendees and pagination',
  })
  @ApiResponse({
    status: 404,
    description: 'Room not found',
  })
  async getRoomDetail(
    @Param('roomId') roomId: string,
    @Query() pagination: PaginationQueryDto,
  ) {
    return this.adminRoomingService.getRoomDetail(roomId, pagination);
  }

  @Patch('rooms/:roomId')
  @ApiOperation({ summary: 'Update a room (validates capacity constraints)' })
  @ApiParam({
    name: 'roomId',
    description: 'Room ID',
    example: 'cmfb1ohif0001moz71dnsnqy6',
  })
  @ApiResponse({
    status: 200,
    description: 'Room updated successfully',
  })
  @ApiResponse({
    status: 400,
    description: 'Bad Request - Cannot reduce capacity below current assignments',
  })
  @ApiResponse({
    status: 404,
    description: 'Room not found',
  })
  async updateRoom(
    @Param('roomId') roomId: string,
    @Body() updateRoomDto: UpdateRoomDto,
  ) {
    return this.adminRoomingService.updateRoom(roomId, updateRoomDto);
  }

  @Delete('rooms/:roomId')
  @ApiOperation({ summary: 'Delete a room (only if empty)' })
  @ApiParam({
    name: 'roomId',
    description: 'Room ID',
    example: 'cmfb1ohif0001moz71dnsnqy6',
  })
  @ApiResponse({
    status: 200,
    description: 'Room deleted successfully',
  })
  @ApiResponse({
    status: 400,
    description: 'Bad Request - Room has assigned attendees',
  })
  @ApiResponse({
    status: 404,
    description: 'Room not found',
  })
  async deleteRoom(@Param('roomId') roomId: string) {
    return this.adminRoomingService.deleteRoom(roomId);
  }

  // Assignment management
  @Post('assignments/bulk')
  @ApiOperation({ summary: 'Assign multiple attendees to a room (transactional)' })
  @ApiResponse({
    status: 201,
    description: 'Attendees assigned to room successfully',
  })
  @ApiResponse({
    status: 400,
    description: 'Bad Request - Room at capacity or attendees already assigned',
  })
  @ApiResponse({
    status: 404,
    description: 'Room or attendees not found',
  })
  async assignAttendeesToRoom(@Body() assignment: BulkAssignDto) {
    return this.adminRoomingService.assignAttendeesToRoom(assignment);
  }

  @Post('assignments')
  @ApiOperation({ summary: 'Assign single attendee to room (enforces capacity)' })
  @ApiResponse({
    status: 201,
    description: 'Attendee assigned to room successfully',
  })
  @ApiResponse({
    status: 400,
    description: 'Bad Request - Room at capacity or attendee already assigned',
  })
  @ApiResponse({
    status: 404,
    description: 'Room or attendee not found',
  })
  async assignAttendeeToRoom(@Body() assignment: RoomAssignmentDto) {
    return this.adminRoomingService.assignAttendeeToRoom(assignment);
  }

  @Delete('assignments/bulk')
  @ApiOperation({ summary: 'Unassign multiple attendees from their rooms' })
  @ApiResponse({
    status: 200,
    description: 'Attendees unassigned successfully',
  })
  @ApiResponse({
    status: 404,
    description: 'No room assignments found for attendees',
  })
  async unassignAttendees(@Body() body: { attendeeIds: string[] }) {
    return this.adminRoomingService.unassignAttendees(body.attendeeIds);
  }

  @Delete('assignments/:attendeeId')
  @ApiOperation({ summary: 'Unassign attendee from their current room' })
  @ApiParam({
    name: 'attendeeId',
    description: 'Attendee ID',
    example: 'cmfb1ohif0001moz71dnsnqy6',
  })
  @ApiResponse({
    status: 200,
    description: 'Attendee unassigned from room successfully',
  })
  @ApiResponse({
    status: 404,
    description: 'No room assignment found for attendee',
  })
  async unassignAttendeeFromRoom(@Param('attendeeId') attendeeId: string) {
    return this.adminRoomingService.unassignAttendeeFromRoom(attendeeId);
  }

  // Legacy endpoints for backward compatibility
  @Get('rooms')
  @ApiOperation({ summary: 'List all rooms with assigned guests (legacy)' })
  @ApiResponse({
    status: 200,
    description: 'List of rooms with assignment details',
    type: [RoomWithAssignmentsDto],
  })
  async listRoomsWithAssignments() {
    return this.adminRoomingService.listRoomsWithAssignments();
  }

  @Post('rooms')
  @ApiOperation({ summary: 'Create rooms (bulk creation allowed, legacy)' })
  @ApiResponse({
    status: 201,
    description: 'Rooms created successfully',
  })
  async createRooms(@Body() createRoomsDto: CreateRoomsDto) {
    return this.adminRoomingService.createRooms(createRoomsDto.rooms);
  }
}
