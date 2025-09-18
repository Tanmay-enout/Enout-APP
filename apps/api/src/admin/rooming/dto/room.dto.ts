import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsNumber, IsOptional, Min, IsUUID } from 'class-validator';

export class CreateRoomDto {
  @ApiProperty({
    description: 'Event ID',
    example: 'cmfb1ohi90000moz7uzdwn7f6',
  })
  @IsString()
  @IsNotEmpty()
  @IsUUID()
  eventId: string;

  @ApiProperty({
    description: 'Room name',
    example: 'Executive Suite 101',
  })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({
    description: 'Room capacity (maximum number of guests)',
    example: 2,
    minimum: 1,
  })
  @IsNumber()
  @Min(1)
  capacity: number;

  @ApiPropertyOptional({
    description: 'Building name',
    example: 'Main Building',
  })
  @IsOptional()
  @IsString()
  building?: string;

  @ApiPropertyOptional({
    description: 'Floor number or name',
    example: '3rd Floor',
  })
  @IsOptional()
  @IsString()
  floor?: string;

  @ApiPropertyOptional({
    description: 'Additional notes about the room',
    example: 'Near elevator, accessible room',
  })
  @IsOptional()
  @IsString()
  notes?: string;
}

export class CreateRoomsDto {
  @ApiProperty({
    description: 'Array of rooms to create',
    type: [CreateRoomDto],
  })
  rooms: CreateRoomDto[];
}

export class RoomAssignmentDto {
  @ApiProperty({
    description: 'Room ID',
    example: 'room_001',
  })
  @IsString()
  @IsNotEmpty()
  roomId: string;

  @ApiProperty({
    description: 'Attendee ID',
    example: 'cmfb1ohif0001moz71dnsnqy6',
  })
  @IsString()
  @IsNotEmpty()
  attendeeId: string;
}

export class UpdateRoomDto {
  @ApiPropertyOptional({
    description: 'Room name',
    example: 'Executive Suite 101',
  })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  name?: string;

  @ApiPropertyOptional({
    description: 'Room capacity (maximum number of guests)',
    example: 2,
    minimum: 1,
  })
  @IsOptional()
  @IsNumber()
  @Min(1)
  capacity?: number;

  @ApiPropertyOptional({
    description: 'Building name',
    example: 'Main Building',
  })
  @IsOptional()
  @IsString()
  building?: string;

  @ApiPropertyOptional({
    description: 'Floor number or name',
    example: '3rd Floor',
  })
  @IsOptional()
  @IsString()
  floor?: string;

  @ApiPropertyOptional({
    description: 'Additional notes about the room',
    example: 'Near elevator, accessible room',
  })
  @IsOptional()
  @IsString()
  notes?: string;
}

export class BulkAssignDto {
  @ApiProperty({
    description: 'Room ID',
    example: 'cmfb1ohif0001moz71dnsnqy6',
  })
  @IsString()
  @IsNotEmpty()
  @IsUUID()
  roomId: string;

  @ApiProperty({
    description: 'Array of attendee IDs to assign',
    type: [String],
    example: ['cmfb1ohif0001moz71dnsnqy6', 'cmfb1ohif0002moz71dnsnqy7'],
  })
  @IsString({ each: true })
  @IsNotEmpty({ each: true })
  @IsUUID('4', { each: true })
  attendeeIds: string[];
}

export class RoomWithAssignmentsDto {
  @ApiProperty({
    description: 'Room ID',
    example: 'cmfb1ohif0001moz71dnsnqy6',
  })
  id: string;

  @ApiProperty({
    description: 'Event ID',
    example: 'cmfb1ohi90000moz7uzdwn7f6',
  })
  eventId: string;

  @ApiProperty({
    description: 'Room name',
    example: 'Executive Suite 101',
  })
  name: string;

  @ApiProperty({
    description: 'Room capacity (maximum number of guests)',
    example: 2,
  })
  capacity: number;

  @ApiPropertyOptional({
    description: 'Building name',
    example: 'Main Building',
  })
  building?: string;

  @ApiPropertyOptional({
    description: 'Floor number or name',
    example: '3rd Floor',
  })
  floor?: string;

  @ApiPropertyOptional({
    description: 'Additional notes about the room',
    example: 'Near elevator, accessible room',
  })
  notes?: string;

  @ApiProperty({
    description: 'Currently assigned guests count',
    example: 1,
  })
  assignedCount: number;

  @ApiProperty({
    description: 'Available capacity',
    example: 1,
  })
  availableCapacity: number;

  @ApiProperty({
    description: 'Room creation timestamp',
    example: '2024-01-15T10:30:00Z',
  })
  createdAt: string;

  @ApiProperty({
    description: 'Room last update timestamp',
    example: '2024-01-15T10:30:00Z',
  })
  updatedAt: string;

  @ApiPropertyOptional({
    description: 'Assigned guests details',
    type: Array,
  })
  assignedGuests?: Array<{
    id: string;
    firstName?: string;
    lastName?: string;
    email: string;
    assignedAt: string;
  }>;
}

export class UnassignedAttendeeDto {
  @ApiProperty({
    description: 'Attendee ID',
    example: 'cmfb1ohif0001moz71dnsnqy6',
  })
  id: string;

  @ApiProperty({
    description: 'First name',
    example: 'John',
  })
  firstName?: string;

  @ApiProperty({
    description: 'Last name',
    example: 'Doe',
  })
  lastName?: string;

  @ApiProperty({
    description: 'Email address',
    example: 'john.doe@example.com',
  })
  email: string;

  @ApiProperty({
    description: 'Company',
    example: 'Acme Corp',
  })
  company?: string;

  @ApiProperty({
    description: 'Attendee status',
    example: 'ACCEPTED',
  })
  status: string;
}

export class PaginationQueryDto {
  @ApiPropertyOptional({
    description: 'Page number (1-based)',
    example: 1,
    minimum: 1,
  })
  @IsOptional()
  @IsNumber()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({
    description: 'Number of items per page',
    example: 10,
    minimum: 1,
    maximum: 100,
  })
  @IsOptional()
  @IsNumber()
  @Min(1)
  limit?: number = 10;

  @ApiPropertyOptional({
    description: 'Search term for filtering',
    example: 'John',
  })
  @IsOptional()
  @IsString()
  search?: string;
}
