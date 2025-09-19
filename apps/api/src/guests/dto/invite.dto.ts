import { ApiProperty } from '@nestjs/swagger';
import { IsArray, IsString, IsOptional, IsEnum, IsNotEmpty } from 'class-validator';

export enum InviteStatus {
  INVITED = 'INVITED',
  PENDING = 'PENDING',
}

export class SingleInviteDto {
  @ApiProperty({
    description: 'Attendee ID to send invitation to',
    example: 'cmfb1ohi90000moz7uzdwn7f6',
  })
  @IsString()
  @IsNotEmpty()
  attendeeId: string;
}

export class BulkInviteDto {
  @ApiProperty({
    description: 'List of attendee IDs to send invitations to',
    example: ['cmfb1ohi90000moz7uzdwn7f6', 'cmfb1ohi90001moz7uzdwn7f7'],
    required: false,
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  attendeeIds?: string[];

  @ApiProperty({
    description: 'Filter by status to send invitations to all matching attendees',
    enum: InviteStatus,
    example: InviteStatus.INVITED,
    required: false,
  })
  @IsOptional()
  @IsEnum(InviteStatus)
  status?: InviteStatus;
}

export class InviteErrorDto {
  @ApiProperty({
    description: 'Attendee ID that failed',
    example: 'cmfb1ohi90000moz7uzdwn7f6',
  })
  id: string;

  @ApiProperty({
    description: 'Reason for failure',
    example: 'Rate limited',
  })
  reason: string;
}

export class InviteResponseDto {
  @ApiProperty({
    description: 'Number of invitations sent successfully',
    example: 5,
  })
  sent: number;

  @ApiProperty({
    description: 'List of failed invitations with reasons',
    type: [InviteErrorDto],
  })
  failed: InviteErrorDto[];

  @ApiProperty({
    description: 'Whether this was a simulation (SMTP not configured)',
    example: false,
  })
  simulated?: boolean;
}



