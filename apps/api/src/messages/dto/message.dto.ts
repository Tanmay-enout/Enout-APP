import { ApiProperty } from '@nestjs/swagger';

export class AttachmentDto {
  @ApiProperty({ example: 'att_123' })
  id: string;

  @ApiProperty({ example: 'document.pdf' })
  name: string;

  @ApiProperty({ example: 'https://example.com/files/document.pdf' })
  url: string;
}

export class MessageDto {
  @ApiProperty({ example: 'msg_123' })
  id: string;

  @ApiProperty({ example: 'Welcome to Brevo Annual Off-site 2025' })
  subject: string;

  @ApiProperty({ example: 'We are excited to have you join us for our annual company off-site...' })
  body: string;

  @ApiProperty({ example: '2025-01-15T10:30:00Z' })
  createdAt: string;

  @ApiProperty({ example: false })
  read: boolean;

  @ApiProperty({ type: [AttachmentDto] })
  attachments: AttachmentDto[];
}
