import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsOptional, IsArray, ValidateNested, IsInt, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateMessageAttachmentDto {
  @ApiProperty({
    description: 'Filename of the attachment',
    example: 'document.pdf',
  })
  @IsString()
  @IsNotEmpty()
  filename: string;

  @ApiProperty({
    description: 'MIME type of the attachment',
    example: 'application/pdf',
  })
  @IsString()
  @IsNotEmpty()
  mimeType: string;

  @ApiProperty({
    description: 'Size of the attachment in bytes',
    example: 1024000,
  })
  @IsInt()
  @Min(0)
  sizeBytes: number;

  @ApiProperty({
    description: 'Storage key for the attachment (for future file upload implementation)',
    example: 'attachments/2024/01/document.pdf',
  })
  @IsString()
  @IsNotEmpty()
  storageKey: string;
}

export class CreateMessageDto {
  @ApiProperty({
    description: 'Subject of the message',
    example: 'Important Event Update',
  })
  @IsString()
  @IsNotEmpty()
  subject: string;

  @ApiProperty({
    description: 'Body content of the message',
    example: 'This is an important update about the upcoming event...',
  })
  @IsString()
  @IsNotEmpty()
  body: string;

  @ApiProperty({
    description: 'List of attachment metadata',
    type: [CreateMessageAttachmentDto],
    required: false,
  })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateMessageAttachmentDto)
  attachments?: CreateMessageAttachmentDto[];
}


