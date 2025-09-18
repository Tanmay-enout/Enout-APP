import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsArray, IsOptional } from 'class-validator';

export class CreateBroadcastMessageDto {
  @ApiProperty({
    description: 'Array of recipient IDs',
    example: ['cmfb1ohif0001moz71dnsnqy6', 'cmfb1ohif0002moz7842d81gi'],
    type: [String],
  })
  @IsArray()
  @IsNotEmpty()
  recipientIds: string[];

  @ApiProperty({
    description: 'Message subject',
    example: 'Important Update: Event Schedule Change',
  })
  @IsString()
  @IsNotEmpty()
  subject: string;

  @ApiProperty({
    description: 'Message body content',
    example: 'Dear attendees, we have made some changes to the event schedule...',
  })
  @IsString()
  @IsNotEmpty()
  body: string;

  @ApiPropertyOptional({
    description: 'Array of attachment URLs',
    example: ['https://example.com/files/schedule.pdf'],
    type: [String],
  })
  @IsOptional()
  @IsArray()
  attachments?: string[];
}

export class BroadcastMessageDto {
  @ApiProperty({
    description: 'Message ID',
    example: 'cmfb1ohi90000moz7uzdwn7f6',
  })
  id: string;

  @ApiProperty({
    description: 'Message subject',
    example: 'Important Update: Event Schedule Change',
  })
  subject: string;

  @ApiProperty({
    description: 'Message body content',
    example: 'Dear attendees, we have made some changes to the event schedule...',
  })
  body: string;

  @ApiProperty({
    description: 'Array of recipient IDs',
    example: ['cmfb1ohif0001moz71dnsnqy6', 'cmfb1ohif0002moz7842d81gi'],
    type: [String],
  })
  recipientIds: string[];

  @ApiProperty({
    description: 'Array of attachment URLs',
    example: ['https://example.com/files/schedule.pdf'],
    type: [String],
  })
  attachments: string[];

  @ApiProperty({
    description: 'Date and time when message was sent',
    example: '2025-01-15T10:30:00Z',
  })
  sentAt: string;

  @ApiProperty({
    description: 'ID of admin user who created the message',
    example: 'admin_user_id_123',
  })
  createdBy: string;
}
