import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsInt, Min, Max, IsMimeType } from 'class-validator';

export class PresignedUploadRequestDto {
  @ApiProperty({
    description: 'Original filename of the file to upload',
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
  @Max(104857600) // 100MB max for validation (actual limit set in service)
  sizeBytes: number;
}

export class PresignedUploadResponseDto {
  @ApiProperty({
    description: 'Presigned URL for uploading the file',
    example: 'https://bucket.s3.region.amazonaws.com/messages/msg-123/uuid-filename.pdf?X-Amz-Algorithm=...',
  })
  uploadUrl: string;

  @ApiProperty({
    description: 'Storage key for the uploaded file',
    example: 'messages/msg-123/uuid-filename.pdf',
  })
  storageKey: string;

  @ApiProperty({
    description: 'URL expiration time in seconds',
    example: 3600,
  })
  expiresIn: number;
}

export class PresignedDownloadResponseDto {
  @ApiProperty({
    description: 'Presigned URL for downloading the file',
    example: 'https://bucket.s3.region.amazonaws.com/messages/msg-123/uuid-filename.pdf?X-Amz-Algorithm=...',
  })
  downloadUrl: string;

  @ApiProperty({
    description: 'URL expiration time in seconds',
    example: 3600,
  })
  expiresIn: number;
}


