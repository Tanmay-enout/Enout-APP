import { Injectable, BadRequestException, Logger } from '@nestjs/common';
import { S3Client, PutObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { v4 as uuidv4 } from 'uuid';

export interface PresignedUploadRequest {
  filename: string;
  mimeType: string;
  sizeBytes: number;
}

export interface PresignedUploadResponse {
  uploadUrl: string;
  storageKey: string;
  expiresIn: number;
}

export interface PresignedDownloadResponse {
  downloadUrl: string;
  expiresIn: number;
}

@Injectable()
export class StorageService {
  private readonly logger = new Logger(StorageService.name);
  private readonly s3Client: S3Client | null = null;
  private readonly bucket: string;
  private readonly maxAttachmentBytes: number;
  private readonly allowedMimeTypes: Set<string>;

  constructor() {
    this.bucket = process.env.S3_BUCKET || '';
    this.maxAttachmentBytes = parseInt(process.env.MAX_ATTACHMENT_BYTES || '10485760'); // 10MB default
    
    // Initialize allowed MIME types
    this.allowedMimeTypes = new Set([
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.ms-powerpoint',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      'text/plain',
      'text/csv',
      'image/jpeg',
      'image/png',
      'image/gif',
      'image/webp',
      'application/zip',
      'application/x-zip-compressed',
    ]);

    // Initialize S3 client if storage is configured
    if (this.isStorageConfigured()) {
      this.s3Client = new S3Client({
        endpoint: process.env.S3_ENDPOINT || undefined,
        region: process.env.S3_REGION || 'us-east-1',
        credentials: {
          accessKeyId: process.env.S3_ACCESS_KEY_ID!,
          secretAccessKey: process.env.S3_SECRET_ACCESS_KEY!,
        },
        forcePathStyle: !!process.env.S3_ENDPOINT, // Use path style for S3-compatible services
      });
    }
  }

  private isStorageConfigured(): boolean {
    return !!(
      process.env.STORAGE_DRIVER === 'S3' &&
      process.env.S3_BUCKET &&
      process.env.S3_REGION &&
      process.env.S3_ACCESS_KEY_ID &&
      process.env.S3_SECRET_ACCESS_KEY
    );
  }

  private validateStorageConfiguration(): void {
    if (!this.isStorageConfigured()) {
      throw new BadRequestException(
        'Storage not configured. Please set STORAGE_DRIVER=S3, S3_BUCKET, S3_REGION, S3_ACCESS_KEY_ID, and S3_SECRET_ACCESS_KEY environment variables.'
      );
    }
  }

  private validateFileRequest(request: PresignedUploadRequest): void {
    // Validate file size
    if (request.sizeBytes <= 0) {
      throw new BadRequestException('File size must be greater than 0');
    }

    if (request.sizeBytes > this.maxAttachmentBytes) {
      throw new BadRequestException(
        `File size ${request.sizeBytes} bytes exceeds maximum allowed size of ${this.maxAttachmentBytes} bytes`
      );
    }

    // Validate MIME type
    if (!this.allowedMimeTypes.has(request.mimeType)) {
      throw new BadRequestException(
        `MIME type '${request.mimeType}' is not allowed. Allowed types: ${Array.from(this.allowedMimeTypes).join(', ')}`
      );
    }

    // Validate filename
    if (!request.filename || request.filename.trim().length === 0) {
      throw new BadRequestException('Filename is required');
    }

    // Sanitize filename length
    if (request.filename.length > 255) {
      throw new BadRequestException('Filename is too long (maximum 255 characters)');
    }
  }

  private sanitizeFilename(filename: string): string {
    // Remove or replace dangerous characters
    return filename
      .replace(/[^a-zA-Z0-9._-]/g, '_') // Replace non-alphanumeric chars (except ._-) with _
      .replace(/_{2,}/g, '_') // Replace multiple underscores with single
      .replace(/^_+|_+$/g, '') // Remove leading/trailing underscores
      .substring(0, 100); // Limit length
  }

  private generateStorageKey(messageId: string, filename: string): string {
    const sanitizedFilename = this.sanitizeFilename(filename);
    const uuid = uuidv4();
    return `messages/${messageId}/${uuid}-${sanitizedFilename}`;
  }

  async generatePresignedUpload(
    messageId: string,
    request: PresignedUploadRequest
  ): Promise<PresignedUploadResponse> {
    this.validateStorageConfiguration();
    this.validateFileRequest(request);

    const storageKey = this.generateStorageKey(messageId, request.filename);
    const expiresIn = 3600; // 1 hour

    try {
      const command = new PutObjectCommand({
        Bucket: this.bucket,
        Key: storageKey,
        ContentType: request.mimeType,
        ContentLength: request.sizeBytes,
        Metadata: {
          originalFilename: request.filename,
          messageId: messageId,
        },
      });

      const uploadUrl = await getSignedUrl(this.s3Client!, command, {
        expiresIn,
      });

      this.logger.log(`Generated presigned upload URL for ${storageKey}`);

      return {
        uploadUrl,
        storageKey,
        expiresIn,
      };
    } catch (error) {
      this.logger.error(`Failed to generate presigned upload URL: ${error.message}`);
      throw new BadRequestException('Failed to generate upload URL');
    }
  }

  async generatePresignedDownload(storageKey: string): Promise<PresignedDownloadResponse> {
    this.validateStorageConfiguration();

    if (!storageKey || storageKey.trim().length === 0) {
      throw new BadRequestException('Storage key is required');
    }

    const expiresIn = 3600; // 1 hour

    try {
      const command = new GetObjectCommand({
        Bucket: this.bucket,
        Key: storageKey,
      });

      const downloadUrl = await getSignedUrl(this.s3Client!, command, {
        expiresIn,
      });

      this.logger.log(`Generated presigned download URL for ${storageKey}`);

      return {
        downloadUrl,
        expiresIn,
      };
    } catch (error) {
      this.logger.error(`Failed to generate presigned download URL: ${error.message}`);
      throw new BadRequestException('Failed to generate download URL');
    }
  }

  // Utility method to check if storage is available
  isStorageAvailable(): boolean {
    return this.isStorageConfigured() && this.s3Client !== null;
  }

  // Get allowed MIME types for client validation
  getAllowedMimeTypes(): string[] {
    return Array.from(this.allowedMimeTypes);
  }

  // Get maximum file size for client validation
  getMaxFileSize(): number {
    return this.maxAttachmentBytes;
  }
}


