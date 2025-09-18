import { describe, it, expect, beforeEach, vi } from 'vitest';
import { Test } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { SessionsService } from './sessions.service';
import { PrismaService } from '../prisma.service';
import { CreateSessionDto } from './dto/create-session.dto';
import { UpdateSessionDto } from './dto/update-session.dto';

describe('SessionsService', () => {
  let service: SessionsService;
  let prismaService: PrismaService;

  const mockPrismaService = {
    session: {
      findMany: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
      updateMany: vi.fn(),
      deleteMany: vi.fn(),
    },
  };

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [
        SessionsService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile();

    service = module.get<SessionsService>(SessionsService);
    prismaService = module.get<PrismaService>(PrismaService);

    // Reset all mocks before each test
    vi.clearAllMocks();
    
    // Ensure the service has the mocked prisma service
    (service as any).prisma = mockPrismaService;
  });

  describe('findAllByEventId', () => {
    it('should return sessions for a specific event', async () => {
      const eventId = 'event-1';
      const mockSessions = [
        {
          id: 'session-1',
          eventId,
          title: 'Session 1',
          startAt: new Date('2025-06-15T09:00:00Z'),
          endAt: new Date('2025-06-15T10:00:00Z'),
        },
        {
          id: 'session-2',
          eventId,
          title: 'Session 2',
          startAt: new Date('2025-06-15T11:00:00Z'),
          endAt: new Date('2025-06-15T12:00:00Z'),
        },
      ];

      mockPrismaService.session.findMany.mockResolvedValue(mockSessions);

      const result = await service.findAllByEventId(eventId);

      expect(result).toEqual(mockSessions);
      expect(mockPrismaService.session.findMany).toHaveBeenCalledWith({
        where: { eventId },
        orderBy: { startAt: 'asc' },
      });
    });

    it('should return empty array when no sessions exist for event', async () => {
      const eventId = 'event-1';
      mockPrismaService.session.findMany.mockResolvedValue([]);

      const result = await service.findAllByEventId(eventId);

      expect(result).toEqual([]);
      expect(mockPrismaService.session.findMany).toHaveBeenCalledWith({
        where: { eventId },
        orderBy: { startAt: 'asc' },
      });
    });
  });

  describe('findOneByIdAndEventId', () => {
    it('should return a session when found', async () => {
      const sessionId = 'session-1';
      const eventId = 'event-1';
      const mockSession = {
        id: sessionId,
        eventId,
        title: 'Test Session',
        startAt: new Date('2025-06-15T09:00:00Z'),
        endAt: new Date('2025-06-15T10:00:00Z'),
      };

      mockPrismaService.session.findFirst.mockResolvedValue(mockSession);

      const result = await service.findOneByIdAndEventId(sessionId, eventId);

      expect(result).toEqual(mockSession);
      expect(mockPrismaService.session.findFirst).toHaveBeenCalledWith({
        where: { id: sessionId, eventId },
      });
    });

    it('should throw NotFoundException when session not found', async () => {
      const sessionId = 'session-1';
      const eventId = 'event-1';

      mockPrismaService.session.findFirst.mockResolvedValue(null);

      await expect(
        service.findOneByIdAndEventId(sessionId, eventId),
      ).rejects.toThrow(NotFoundException);
      expect(mockPrismaService.session.findFirst).toHaveBeenCalledWith({
        where: { id: sessionId, eventId },
      });
    });

    it('should not find session from different event', async () => {
      const sessionId = 'session-1';
      const eventId = 'event-1';
      const differentEventId = 'event-2';

      mockPrismaService.session.findFirst.mockResolvedValue(null);

      await expect(
        service.findOneByIdAndEventId(sessionId, differentEventId),
      ).rejects.toThrow(NotFoundException);
      expect(mockPrismaService.session.findFirst).toHaveBeenCalledWith({
        where: { id: sessionId, eventId: differentEventId },
      });
    });
  });

  describe('create', () => {
    it('should create a new session', async () => {
      const eventId = 'event-1';
      const createSessionDto: CreateSessionDto = {
        title: 'New Session',
        description: 'Session description',
        location: 'Room A',
        startAt: '2025-06-15T09:00:00Z',
        endAt: '2025-06-15T10:00:00Z',
        createdByEmail: 'admin@example.com',
      };

      const mockCreatedSession = {
        id: 'session-1',
        eventId,
        ...createSessionDto,
        startAt: new Date(createSessionDto.startAt),
        endAt: new Date(createSessionDto.endAt),
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockPrismaService.session.create.mockResolvedValue(mockCreatedSession);

      const result = await service.create(eventId, createSessionDto);

      expect(result).toEqual(mockCreatedSession);
      expect(mockPrismaService.session.create).toHaveBeenCalledWith({
        data: {
          title: 'New Session',
          description: 'Session description',
          location: 'Room A',
          eventId,
          startAt: new Date('2025-06-15T09:00:00Z'),
          endAt: new Date('2025-06-15T10:00:00Z'),
          createdByEmail: 'admin@example.com',
        },
      });
    });

    it('should create session with minimal required fields', async () => {
      const eventId = 'event-1';
      const createSessionDto: CreateSessionDto = {
        title: 'Minimal Session',
        startAt: '2025-06-15T09:00:00Z',
        endAt: '2025-06-15T10:00:00Z',
      };

      const mockCreatedSession = {
        id: 'session-1',
        eventId,
        ...createSessionDto,
        startAt: new Date(createSessionDto.startAt),
        endAt: new Date(createSessionDto.endAt),
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockPrismaService.session.create.mockResolvedValue(mockCreatedSession);

      const result = await service.create(eventId, createSessionDto);

      expect(result).toEqual(mockCreatedSession);
      expect(mockPrismaService.session.create).toHaveBeenCalledWith({
        data: {
          title: 'Minimal Session',
          eventId,
          startAt: new Date('2025-06-15T09:00:00Z'),
          endAt: new Date('2025-06-15T10:00:00Z'),
        },
      });
    });
  });

  describe('update', () => {
    it('should update a session successfully', async () => {
      const sessionId = 'session-1';
      const eventId = 'event-1';
      const updateSessionDto: UpdateSessionDto = {
        title: 'Updated Session',
        description: 'Updated description',
        startAt: '2025-06-15T10:00:00Z',
        endAt: '2025-06-15T11:00:00Z',
      };

      const mockUpdatedSession = {
        id: sessionId,
        eventId,
        ...updateSessionDto,
        startAt: new Date(updateSessionDto.startAt!),
        endAt: new Date(updateSessionDto.endAt!),
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockPrismaService.session.updateMany.mockResolvedValue({ count: 1 });
      mockPrismaService.session.findFirst.mockResolvedValue(mockUpdatedSession);

      const result = await service.update(sessionId, eventId, updateSessionDto);

      expect(result).toEqual(mockUpdatedSession);
      expect(mockPrismaService.session.updateMany).toHaveBeenCalledWith({
        where: { id: sessionId, eventId },
        data: {
          title: 'Updated Session',
          description: 'Updated description',
          startAt: new Date('2025-06-15T10:00:00Z'),
          endAt: new Date('2025-06-15T11:00:00Z'),
        },
      });
    });

    it('should throw NotFoundException when session not found', async () => {
      const sessionId = 'session-1';
      const eventId = 'event-1';
      const updateSessionDto: UpdateSessionDto = {
        title: 'Updated Session',
      };

      mockPrismaService.session.updateMany.mockResolvedValue({ count: 0 });

      await expect(
        service.update(sessionId, eventId, updateSessionDto),
      ).rejects.toThrow(NotFoundException);
      expect(mockPrismaService.session.updateMany).toHaveBeenCalledWith({
        where: { id: sessionId, eventId },
        data: { title: 'Updated Session' },
      });
    });

    it('should not update session from different event', async () => {
      const sessionId = 'session-1';
      const eventId = 'event-1';
      const differentEventId = 'event-2';
      const updateSessionDto: UpdateSessionDto = {
        title: 'Updated Session',
      };

      mockPrismaService.session.updateMany.mockResolvedValue({ count: 0 });

      await expect(
        service.update(sessionId, differentEventId, updateSessionDto),
      ).rejects.toThrow(NotFoundException);
      expect(mockPrismaService.session.updateMany).toHaveBeenCalledWith({
        where: { id: sessionId, eventId: differentEventId },
        data: { title: 'Updated Session' },
      });
    });

    it('should handle partial updates', async () => {
      const sessionId = 'session-1';
      const eventId = 'event-1';
      const updateSessionDto: UpdateSessionDto = {
        title: 'Updated Title Only',
      };

      const mockUpdatedSession = {
        id: sessionId,
        eventId,
        title: 'Updated Title Only',
        startAt: new Date('2025-06-15T09:00:00Z'),
        endAt: new Date('2025-06-15T10:00:00Z'),
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockPrismaService.session.updateMany.mockResolvedValue({ count: 1 });
      mockPrismaService.session.findFirst.mockResolvedValue(mockUpdatedSession);

      const result = await service.update(sessionId, eventId, updateSessionDto);

      expect(result).toEqual(mockUpdatedSession);
      expect(mockPrismaService.session.updateMany).toHaveBeenCalledWith({
        where: { id: sessionId, eventId },
        data: { title: 'Updated Title Only' },
      });
    });
  });

  describe('remove', () => {
    it('should delete a session successfully', async () => {
      const sessionId = 'session-1';
      const eventId = 'event-1';

      mockPrismaService.session.deleteMany.mockResolvedValue({ count: 1 });

      const result = await service.remove(sessionId, eventId);

      expect(result).toEqual({ message: 'Session deleted successfully' });
      expect(mockPrismaService.session.deleteMany).toHaveBeenCalledWith({
        where: { id: sessionId, eventId },
      });
    });

    it('should throw NotFoundException when session not found', async () => {
      const sessionId = 'session-1';
      const eventId = 'event-1';

      mockPrismaService.session.deleteMany.mockResolvedValue({ count: 0 });

      await expect(service.remove(sessionId, eventId)).rejects.toThrow(
        NotFoundException,
      );
      expect(mockPrismaService.session.deleteMany).toHaveBeenCalledWith({
        where: { id: sessionId, eventId },
      });
    });

    it('should not delete session from different event', async () => {
      const sessionId = 'session-1';
      const eventId = 'event-1';
      const differentEventId = 'event-2';

      mockPrismaService.session.deleteMany.mockResolvedValue({ count: 0 });

      await expect(service.remove(sessionId, differentEventId)).rejects.toThrow(
        NotFoundException,
      );
      expect(mockPrismaService.session.deleteMany).toHaveBeenCalledWith({
        where: { id: sessionId, eventId: differentEventId },
      });
    });
  });
});
