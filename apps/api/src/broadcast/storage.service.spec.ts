import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException } from '@nestjs/common';
import { StorageService } from './storage.service';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

// Mock AWS SDK
vi.mock('@aws-sdk/client-s3', () => ({
  S3Client: vi.fn().mockImplementation(() => ({
    send: vi.fn(),
  })),
  PutObjectCommand: vi.fn(),
  GetObjectCommand: vi.fn(),
}));

vi.mock('@aws-sdk/s3-request-presigner', () => ({
  getSignedUrl: vi.fn(),
}));

vi.mock('uuid', () => ({
  v4: vi.fn(() => 'test-uuid-123'),
}));

describe('StorageService', () => {
  let service: StorageService;

  const originalEnv = process.env;

  beforeEach(async () => {
    // Reset environment variables
    process.env = { ...originalEnv };
    
    const module: TestingModule = await Test.createTestingModule({
      providers: [StorageService],
    }).compile();

    service = module.get<StorageService>(StorageService);
  });

  afterEach(() => {
    process.env = originalEnv;
    vi.clearAllMocks();
  });

  describe('constructor', () => {
    it('should initialize with default values when storage is not configured', () => {
      expect(service.getAllowedMimeTypes()).toContain('application/pdf');
      expect(service.getMaxFileSize()).toBe(10485760); // 10MB default
      expect(service.isStorageAvailable()).toBe(false);
    });

    it('should initialize with configured values when storage is configured', () => {
      process.env.STORAGE_DRIVER = 'S3';
      process.env.S3_BUCKET = 'test-bucket';
      process.env.S3_REGION = 'us-east-1';
      process.env.S3_ACCESS_KEY_ID = 'test-key';
      process.env.S3_SECRET_ACCESS_KEY = 'test-secret';
      process.env.MAX_ATTACHMENT_BYTES = '20971520'; // 20MB

      const newService = new StorageService();
      expect(newService.getMaxFileSize()).toBe(20971520);
      expect(newService.isStorageAvailable()).toBe(true);
    });
  });

  describe('generatePresignedUpload', () => {
    beforeEach(() => {
      // Mock storage configuration
      process.env.STORAGE_DRIVER = 'S3';
      process.env.S3_BUCKET = 'test-bucket';
      process.env.S3_REGION = 'us-east-1';
      process.env.S3_ACCESS_KEY_ID = 'test-key';
      process.env.S3_SECRET_ACCESS_KEY = 'test-secret';
    });

    it('should throw BadRequestException when storage is not configured', async () => {
      process.env.STORAGE_DRIVER = undefined;
      const newService = new StorageService();

      const request = {
        filename: 'test.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 1024,
      };

      await expect(
        newService.generatePresignedUpload('message-123', request)
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException for invalid file size', async () => {
      const request = {
        filename: 'test.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 0,
      };

      await expect(
        service.generatePresignedUpload('message-123', request)
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException for file size exceeding limit', async () => {
      const request = {
        filename: 'test.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 10485761, // Exceeds 10MB default limit
      };

      await expect(
        service.generatePresignedUpload('message-123', request)
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException for invalid MIME type', async () => {
      const request = {
        filename: 'test.exe',
        mimeType: 'application/x-executable',
        sizeBytes: 1024,
      };

      await expect(
        service.generatePresignedUpload('message-123', request)
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException for empty filename', async () => {
      const request = {
        filename: '',
        mimeType: 'application/pdf',
        sizeBytes: 1024,
      };

      await expect(
        service.generatePresignedUpload('message-123', request)
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException for filename too long', async () => {
      const longFilename = 'a'.repeat(256);
      const request = {
        filename: longFilename,
        mimeType: 'application/pdf',
        sizeBytes: 1024,
      };

      await expect(
        service.generatePresignedUpload('message-123', request)
      ).rejects.toThrow(BadRequestException);
    });

    it('should generate presigned upload URL successfully', async () => {
      const { getSignedUrl } = await import('@aws-sdk/s3-request-presigner');
      vi.mocked(getSignedUrl).mockResolvedValue('https://test-bucket.s3.amazonaws.com/presigned-url');

      const request = {
        filename: 'test document.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 1024,
      };

      const result = await service.generatePresignedUpload('message-123', request);

      expect(result.uploadUrl).toBe('https://test-bucket.s3.amazonaws.com/presigned-url');
      expect(result.storageKey).toMatch(/^messages\/message-123\/test-uuid-123-test_document\.pdf$/);
      expect(result.expiresIn).toBe(3600);
    });

    it('should sanitize filename properly', async () => {
      const { getSignedUrl } = await import('@aws-sdk/s3-request-presigner');
      vi.mocked(getSignedUrl).mockResolvedValue('https://test-bucket.s3.amazonaws.com/presigned-url');

      const request = {
        filename: 'test@#$%^&*()document.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 1024,
      };

      const result = await service.generatePresignedUpload('message-123', request);

      expect(result.storageKey).toMatch(/^messages\/message-123\/test-uuid-123-test_document\.pdf$/);
    });

    it('should handle AWS SDK errors', async () => {
      const { getSignedUrl } = await import('@aws-sdk/s3-request-presigner');
      vi.mocked(getSignedUrl).mockRejectedValue(new Error('AWS Error'));

      const request = {
        filename: 'test.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 1024,
      };

      await expect(
        service.generatePresignedUpload('message-123', request)
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('generatePresignedDownload', () => {
    beforeEach(() => {
      // Mock storage configuration
      process.env.STORAGE_DRIVER = 'S3';
      process.env.S3_BUCKET = 'test-bucket';
      process.env.S3_REGION = 'us-east-1';
      process.env.S3_ACCESS_KEY_ID = 'test-key';
      process.env.S3_SECRET_ACCESS_KEY = 'test-secret';
    });

    it('should throw BadRequestException when storage is not configured', async () => {
      process.env.STORAGE_DRIVER = undefined;
      const newService = new StorageService();

      await expect(
        newService.generatePresignedDownload('messages/msg-123/file.pdf')
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException for empty storage key', async () => {
      await expect(
        service.generatePresignedDownload('')
      ).rejects.toThrow(BadRequestException);
    });

    it('should generate presigned download URL successfully', async () => {
      const { getSignedUrl } = await import('@aws-sdk/s3-request-presigner');
      vi.mocked(getSignedUrl).mockResolvedValue('https://test-bucket.s3.amazonaws.com/download-url');

      const result = await service.generatePresignedDownload('messages/msg-123/file.pdf');

      expect(result.downloadUrl).toBe('https://test-bucket.s3.amazonaws.com/download-url');
      expect(result.expiresIn).toBe(3600);
    });

    it('should handle AWS SDK errors', async () => {
      const { getSignedUrl } = await import('@aws-sdk/s3-request-presigner');
      vi.mocked(getSignedUrl).mockRejectedValue(new Error('AWS Error'));

      await expect(
        service.generatePresignedDownload('messages/msg-123/file.pdf')
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('utility methods', () => {
    it('should return allowed MIME types', () => {
      const mimeTypes = service.getAllowedMimeTypes();
      expect(mimeTypes).toContain('application/pdf');
      expect(mimeTypes).toContain('image/jpeg');
      expect(mimeTypes).toContain('text/plain');
    });

    it('should return max file size', () => {
      expect(service.getMaxFileSize()).toBe(10485760); // 10MB default
    });

    it('should check storage availability', () => {
      expect(service.isStorageAvailable()).toBe(false);
    });
  });

  describe('MIME type validation', () => {
    it('should allow common document types', () => {
      const allowedTypes = service.getAllowedMimeTypes();
      expect(allowedTypes).toContain('application/pdf');
      expect(allowedTypes).toContain('application/msword');
      expect(allowedTypes).toContain('application/vnd.openxmlformats-officedocument.wordprocessingml.document');
    });

    it('should allow common image types', () => {
      const allowedTypes = service.getAllowedMimeTypes();
      expect(allowedTypes).toContain('image/jpeg');
      expect(allowedTypes).toContain('image/png');
      expect(allowedTypes).toContain('image/gif');
    });

    it('should allow common text types', () => {
      const allowedTypes = service.getAllowedMimeTypes();
      expect(allowedTypes).toContain('text/plain');
      expect(allowedTypes).toContain('text/csv');
    });

    it('should allow archive types', () => {
      const allowedTypes = service.getAllowedMimeTypes();
      expect(allowedTypes).toContain('application/zip');
      expect(allowedTypes).toContain('application/x-zip-compressed');
    });
  });
});


