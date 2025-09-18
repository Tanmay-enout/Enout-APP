import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsOptional, IsDateString } from 'class-validator';

export class UpdateEventDto {
  @ApiPropertyOptional({
    description: 'Event name',
    example: 'Annual Company Retreat 2025 - Updated',
  })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional({
    description: 'Event description',
    example: 'Updated description for our annual company retreat.',
  })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({
    description: 'Event start date and time (ISO string)',
    example: '2025-06-15T09:00:00.000Z',
  })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({
    description: 'Event end date and time (ISO string)',
    example: '2025-06-17T18:00:00.000Z',
  })
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiPropertyOptional({
    description: 'Event timezone',
    example: 'Europe/Paris',
  })
  @IsOptional()
  @IsString()
  timezone?: string;
}
