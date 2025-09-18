import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { MessageStatus } from './message-query.dto';

export class MessageAttachmentDto {
  @ApiProperty({
    description: 'Attachment ID',
    example: 'cmfb1ohi90000moz7uzdwn7f6',
  })
  id: string;

  @ApiProperty({
    description: 'Filename of the attachment',
    example: 'document.pdf',
  })
  filename: string;

  @ApiProperty({
    description: 'MIME type of the attachment',
    example: 'application/pdf',
  })
  mimeType: string;

  @ApiProperty({
    description: 'Size of the attachment in bytes',
    example: 1024000,
  })
  sizeBytes: number;

  @ApiProperty({
    description: 'Storage key for the attachment',
    example: 'attachments/2024/01/document.pdf',
  })
  storageKey: string;

  @ApiProperty({
    description: 'Creation timestamp',
    example: '2024-01-15T10:30:00Z',
  })
  createdAt: Date;
}

export class MessageRecipientDto {
  @ApiProperty({
    description: 'Recipient ID',
    example: 'cmfb1ohi90000moz7uzdwn7f6',
  })
  id: string;

  @ApiProperty({
    description: 'Attendee ID',
    example: 'cmfb1ohi90000moz7uzdwn7f7',
  })
  attendeeId: string;

  @ApiProperty({
    description: 'Attendee email',
    example: 'john@example.com',
  })
  attendeeEmail: string;

  @ApiProperty({
    description: 'Attendee first name',
    example: 'John',
  })
  attendeeFirstName?: string;

  @ApiProperty({
    description: 'Attendee last name',
    example: 'Doe',
  })
  attendeeLastName?: string;

  @ApiProperty({
    description: 'Delivery status',
    enum: ['PENDING', 'SENT', 'FAILED'],
    example: 'SENT',
  })
  deliveryStatus: string;

  @ApiPropertyOptional({
    description: 'Error message if delivery failed',
    example: 'SMTP connection timeout',
  })
  errorText?: string;

  @ApiPropertyOptional({
    description: 'Timestamp when message was sent',
    example: '2024-01-15T10:30:00Z',
  })
  sentAt?: Date;

  @ApiProperty({
    description: 'Creation timestamp',
    example: '2024-01-15T10:30:00Z',
  })
  createdAt: Date;

  @ApiProperty({
    description: 'Last update timestamp',
    example: '2024-01-15T10:30:00Z',
  })
  updatedAt: Date;
}

export class MessageDto {
  @ApiProperty({
    description: 'Message ID',
    example: 'cmfb1ohi90000moz7uzdwn7f6',
  })
  id: string;

  @ApiProperty({
    description: 'Event ID',
    example: 'cmfb1ohi90000moz7uzdwn7f6',
  })
  eventId: string;

  @ApiProperty({
    description: 'Message subject',
    example: 'Important Event Update',
  })
  subject: string;

  @ApiProperty({
    description: 'Message body',
    example: 'This is an important update about the upcoming event...',
  })
  body: string;

  @ApiProperty({
    description: 'Message status',
    enum: MessageStatus,
    example: MessageStatus.SENT,
  })
  status: MessageStatus;

  @ApiProperty({
    description: 'User ID who created the message',
    example: 'cmfb1ohi90000moz7uzdwn7f6',
  })
  createdBy: string;

  @ApiProperty({
    description: 'Creation timestamp',
    example: '2024-01-15T10:30:00Z',
  })
  createdAt: Date;

  @ApiProperty({
    description: 'Last update timestamp',
    example: '2024-01-15T10:30:00Z',
  })
  updatedAt: Date;

  @ApiProperty({
    description: 'List of message recipients',
    type: [MessageRecipientDto],
  })
  recipients: MessageRecipientDto[];

  @ApiProperty({
    description: 'List of message attachments',
    type: [MessageAttachmentDto],
  })
  attachments: MessageAttachmentDto[];
}

export class MessageListResponseDto {
  @ApiProperty({
    description: 'List of messages',
    type: [MessageDto],
  })
  data: MessageDto[];

  @ApiProperty({
    description: 'Total number of messages',
    example: 25,
  })
  total: number;

  @ApiProperty({
    description: 'Current page number',
    example: 1,
  })
  page: number;

  @ApiProperty({
    description: 'Number of items per page',
    example: 20,
  })
  pageSize: number;

  @ApiProperty({
    description: 'Total number of pages',
    example: 2,
  })
  totalPages: number;
}

export class SendMessageResponseDto {
  @ApiProperty({
    description: 'Number of messages successfully sent',
    example: 5,
  })
  sent: number;

  @ApiProperty({
    description: 'Number of messages that failed to send',
    example: 1,
  })
  failed: number;

  @ApiProperty({
    description: 'List of failed recipients with error details',
    type: [Object],
    example: [
      {
        attendeeId: 'cmfb1ohi90000moz7uzdwn7f6',
        error: 'Invalid email address',
      },
    ],
  })
  failures: Array<{
    attendeeId: string;
    error: string;
  }>;

  @ApiPropertyOptional({
    description: 'Whether the send was simulated (SMTP not configured)',
    example: false,
  })
  simulated?: boolean;
}


