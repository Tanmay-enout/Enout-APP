import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsInt, Min, Max, IsMimeType } from 'class-validator';

export class AttachFileDto {
  @ApiProperty({
    description: 'Original filename of the uploaded file',
    example: 'document.pdf',
  })
  @IsString()
  @IsNotEmpty()
  filename: string;

  @ApiProperty({
    description: 'MIME type of the file',
    example: 'application/pdf',
  })
  @IsString()
  @IsNotEmpty()
  @IsMimeType()
  mimeType: string;

  @ApiProperty({
    description: 'Size of the file in bytes',
    example: 1024000,
    minimum: 1,
  })
  @IsInt()
  @Min(1)
  @Max(104857600) // 100MB max for validation
  sizeBytes: number;

  @ApiProperty({
    description: 'Storage key returned from presigned upload',
    example: 'messages/msg-123/uuid-filename.pdf',
  })
  @IsString()
  @IsNotEmpty()
  storageKey: string;
}


