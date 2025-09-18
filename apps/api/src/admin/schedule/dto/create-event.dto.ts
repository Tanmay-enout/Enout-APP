import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsOptional, IsDateString } from 'class-validator';

export class CreateEventDto {
  @ApiProperty({
    description: 'Event name',
    example: 'Annual Company Retreat 2025',
  })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({
    description: 'Event description',
    example: 'Our annual company retreat focusing on team building and strategy.',
    required: false,
  })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({
    description: 'Event start date and time (ISO string)',
    example: '2025-06-15T09:00:00.000Z',
  })
  @IsDateString()
  startDate: string;

  @ApiProperty({
    description: 'Event end date and time (ISO string)',
    example: '2025-06-17T18:00:00.000Z',
  })
  @IsDateString()
  endDate: string;

  @ApiProperty({
    description: 'Event timezone',
    example: 'Europe/Paris',
    default: 'UTC',
  })
  @IsOptional()
  @IsString()
  timezone?: string;
}
