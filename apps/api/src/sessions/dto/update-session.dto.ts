import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsOptional, IsDateString } from 'class-validator';

export class UpdateSessionDto {
  @ApiPropertyOptional({
    description: 'Session title',
    example: 'Opening Keynote: Future of Technology - Updated',
  })
  @IsOptional()
  @IsString()
  title?: string;

  @ApiPropertyOptional({
    description: 'Session description',
    example: 'An updated inspiring keynote presentation about emerging technologies.',
  })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({
    description: 'Session location',
    example: 'Main Conference Hall B',
  })
  @IsOptional()
  @IsString()
  location?: string;

  @ApiPropertyOptional({
    description: 'Session start date and time (ISO string)',
    example: '2025-06-15T09:30:00.000Z',
  })
  @IsOptional()
  @IsDateString()
  startAt?: string;

  @ApiPropertyOptional({
    description: 'Session end date and time (ISO string)',
    example: '2025-06-15T11:00:00.000Z',
  })
  @IsOptional()
  @IsDateString()
  endAt?: string;

  @ApiPropertyOptional({
    description: 'Email of the user who created this session',
    example: 'admin@company.com',
  })
  @IsOptional()
  @IsString()
  createdByEmail?: string;
}



