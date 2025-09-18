import { describe, it, expect, beforeEach, vi } from 'vitest';
import { NotFoundException } from '@nestjs/common';
import { MessagesService } from './messages.service';
import { PrismaService } from '../prisma.service';

describe('MessagesService', () => {
  let service: MessagesService;
  let prismaService: PrismaService;

  beforeEach(() => {
    // Mock PrismaService
    prismaService = {
      message: {
        findMany: vi.fn(),
        findUnique: vi.fn(),
      },
    } as any;

    service = new MessagesService(prismaService);
  });

  describe('findAll', () => {
    it('should return messages from database', async () => {
      const mockMessages = [
        {
          id: 'msg_001',
          subject: 'Test Message',
          body: 'Test Body',
          createdAt: new Date('2025-01-15T10:30:00Z'),
          read: false,
        },
      ];

      (prismaService.message.findMany as any).mockResolvedValue(mockMessages);

      const messages = await service.findAll();
      expect(messages).toHaveLength(1);
      expect(messages[0]).toHaveProperty('id');
      expect(messages[0]).toHaveProperty('subject');
      expect(messages[0]).toHaveProperty('body');
      expect(messages[0]).toHaveProperty('createdAt');
      expect(messages[0]).toHaveProperty('read');
      expect(messages[0]).toHaveProperty('attachments');
    });
  });

  describe('findOne', () => {
    it('should return a message by id', async () => {
      const mockMessage = {
        id: 'msg_001',
        subject: 'Welcome Message',
        body: 'Test Body',
        createdAt: new Date('2025-01-15T10:30:00Z'),
        read: false,
      };

      (prismaService.message.findUnique as any).mockResolvedValue(mockMessage);

      const message = await service.findOne('msg_001');
      expect(message.id).toBe('msg_001');
      expect(message.subject).toContain('Welcome');
    });

    it('should throw NotFoundException for invalid id', async () => {
      (prismaService.message.findUnique as any).mockResolvedValue(null);

      await expect(service.findOne('invalid_id')).rejects.toThrow(NotFoundException);
    });
  });
});