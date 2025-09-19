import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsOptional, IsDateString } from 'class-validator';

export class CreateSessionDto {
  @ApiProperty({
    description: 'Session title',
    example: 'Opening Keynote: Future of Technology',
  })
  @IsString()
  @IsNotEmpty()
  title: string;

  @ApiPropertyOptional({
    description: 'Session description',
    example: 'An inspiring keynote presentation about emerging technologies and their impact on business.',
  })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({
    description: 'Session location',
    example: 'Main Conference Hall A',
  })
  @IsOptional()
  @IsString()
  location?: string;

  @ApiProperty({
    description: 'Session start date and time (ISO string)',
    example: '2025-06-15T09:00:00.000Z',
  })
  @IsDateString()
  startAt: string;

  @ApiProperty({
    description: 'Session end date and time (ISO string)',
    example: '2025-06-15T10:30:00.000Z',
  })
  @IsDateString()
  endAt: string;

  @ApiPropertyOptional({
    description: 'Email of the user who created this session',
    example: 'admin@company.com',
  })
  @IsOptional()
  @IsString()
  createdByEmail?: string;
}



