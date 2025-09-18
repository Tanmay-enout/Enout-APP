import { Test, TestingModule } from '@nestjs/testing';
import { GuestsService } from './guests.service';
import { PrismaService } from '../prisma.service';
import { EmailService } from '../auth/email.service';
import { NotFoundException, BadRequestException } from '@nestjs/common';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { InviteStatus } from './dto/invite.dto';

describe('GuestsService', () => {
  let service: GuestsService;
  let prismaService: any;
  let emailService: any;

  const mockAttendee = {
    id: 'attendee-1',
    inviteEmail: 'test@example.com',
    firstName: 'John',
    lastName: 'Doe',
    phone: '+1234567890',
    company: 'Test Corp',
    status: 'INVITED',
    notes: 'Test notes',
    invitedCount: 0,
    lastInvitedAt: null,
    event: {
      name: 'Test Event',
    },
  };

  const mockEvent = {
    id: 'event-1',
    name: 'Test Event',
  };

  beforeEach(async () => {
    const mockPrismaService = {
      eventAttendee: {
        findUnique: vi.fn(),
        findMany: vi.fn(),
        update: vi.fn(),
        updateMany: vi.fn(),
        create: vi.fn(),
      },
      event: {
        findUnique: vi.fn(),
        findFirst: vi.fn(),
      },
    };

    const mockEmailService = {
      sendInvitationEmail: vi.fn(),
      isSmtpConfigured: vi.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        GuestsService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
        {
          provide: EmailService,
          useValue: mockEmailService,
        },
      ],
    }).compile();

    service = module.get<GuestsService>(GuestsService);
    prismaService = module.get(PrismaService);
    emailService = module.get(EmailService);
  });

  describe('sendSingleInvite', () => {
    it('should send invitation successfully and update counters', async () => {
      prismaService.eventAttendee.findUnique.mockResolvedValue(mockAttendee);
      emailService.isSmtpConfigured.mockReturnValue(true);
      emailService.sendInvitationEmail.mockResolvedValue(true);
      prismaService.eventAttendee.update.mockResolvedValue(mockAttendee);

      const result = await service.sendSingleInvite('attendee-1');

      expect(result).toEqual({
        sent: 1,
        failed: [],
      });

      expect(emailService.sendInvitationEmail).toHaveBeenCalledWith(
        'test@example.com',
        'John',
        'Test Event',
      );

      expect(prismaService.eventAttendee.update).toHaveBeenCalledWith({
        where: { id: 'attendee-1' },
        data: {
          invitedCount: { increment: 1 },
          lastInvitedAt: expect.any(Date),
        },
      });
    });

    it('should handle rate limiting', async () => {
      const recentlyInvitedAttendee = {
        ...mockAttendee,
        lastInvitedAt: new Date(Date.now() - 30 * 1000), // 30 seconds ago
      };

      prismaService.eventAttendee.findUnique.mockResolvedValue(recentlyInvitedAttendee);

      const result = await service.sendSingleInvite('attendee-1');

      expect(result).toEqual({
        sent: 0,
        failed: [
          {
            id: 'attendee-1',
            reason: 'Rate limited (1 email per minute)',
          },
        ],
      });

      expect(emailService.sendInvitationEmail).not.toHaveBeenCalled();
      expect(prismaService.eventAttendee.update).not.toHaveBeenCalled();
    });

    it('should handle email send failure', async () => {
      prismaService.eventAttendee.findUnique.mockResolvedValue(mockAttendee);
      emailService.isSmtpConfigured.mockReturnValue(true);
      emailService.sendInvitationEmail.mockResolvedValue(false);

      const result = await service.sendSingleInvite('attendee-1');

      expect(result).toEqual({
        sent: 0,
        failed: [
          {
            id: 'attendee-1',
            reason: 'Failed to send email',
          },
        ],
      });

      expect(prismaService.eventAttendee.update).not.toHaveBeenCalled();
    });

    it('should simulate when SMTP is not configured', async () => {
      prismaService.eventAttendee.findUnique.mockResolvedValue(mockAttendee);
      emailService.isSmtpConfigured.mockReturnValue(false);

      const result = await service.sendSingleInvite('attendee-1');

      expect(result).toEqual({
        sent: 1,
        failed: [],
        simulated: true,
      });

      expect(emailService.sendInvitationEmail).not.toHaveBeenCalled();
      expect(prismaService.eventAttendee.update).not.toHaveBeenCalled();
    });

    it('should throw NotFoundException for non-existent attendee', async () => {
      prismaService.eventAttendee.findUnique.mockResolvedValue(null);

      await expect(service.sendSingleInvite('non-existent')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('sendBulkInvite', () => {
    it('should send bulk invitations by attendee IDs', async () => {
      prismaService.event.findUnique.mockResolvedValue(mockEvent);
      prismaService.eventAttendee.findMany.mockResolvedValue([mockAttendee]);
      emailService.isSmtpConfigured.mockReturnValue(true);
      emailService.sendInvitationEmail.mockResolvedValue(true);
      prismaService.eventAttendee.update.mockResolvedValue(mockAttendee);

      const result = await service.sendBulkInvite('event-1', {
        attendeeIds: ['attendee-1'],
      });

      expect(result).toEqual({
        sent: 1,
        failed: [],
      });

      expect(prismaService.eventAttendee.findMany).toHaveBeenCalledWith({
        where: {
          id: { in: ['attendee-1'] },
          eventId: 'event-1',
        },
        include: {
          event: {
            select: { name: true },
          },
        },
      });
    });

    it('should send bulk invitations by status', async () => {
      prismaService.event.findUnique.mockResolvedValue(mockEvent);
      prismaService.eventAttendee.findMany.mockResolvedValue([mockAttendee]);
      emailService.isSmtpConfigured.mockReturnValue(true);
      emailService.sendInvitationEmail.mockResolvedValue(true);
      prismaService.eventAttendee.update.mockResolvedValue(mockAttendee);

      const result = await service.sendBulkInvite('event-1', {
        status: InviteStatus.INVITED,
      });

      expect(result).toEqual({
        sent: 1,
        failed: [],
      });

      expect(prismaService.eventAttendee.findMany).toHaveBeenCalledWith({
        where: {
          eventId: 'event-1',
          status: 'INVITED',
        },
        include: {
          event: {
            select: { name: true },
          },
        },
      });
    });

    it('should throw BadRequestException when neither attendeeIds nor status provided', async () => {
      prismaService.event.findUnique.mockResolvedValue(mockEvent);

      await expect(
        service.sendBulkInvite('event-1', {}),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw NotFoundException for non-existent event', async () => {
      prismaService.event.findUnique.mockResolvedValue(null);

      await expect(
        service.sendBulkInvite('non-existent', { attendeeIds: ['attendee-1'] }),
      ).rejects.toThrow(NotFoundException);
    });

    it('should handle mixed results in bulk invite', async () => {
      const attendees = [
        mockAttendee,
        {
          ...mockAttendee,
          id: 'attendee-2',
          lastInvitedAt: new Date(Date.now() - 30 * 1000), // Rate limited
        },
        {
          ...mockAttendee,
          id: 'attendee-3',
          inviteEmail: 'fail@example.com',
        },
      ];

      prismaService.event.findUnique.mockResolvedValue(mockEvent);
      prismaService.eventAttendee.findMany.mockResolvedValue(attendees);
      emailService.isSmtpConfigured.mockReturnValue(true);
      emailService.sendInvitationEmail
        .mockResolvedValueOnce(true) // First email succeeds
        .mockResolvedValueOnce(false); // Third email fails
      prismaService.eventAttendee.update.mockResolvedValue(mockAttendee);

      const result = await service.sendBulkInvite('event-1', {
        attendeeIds: ['attendee-1', 'attendee-2', 'attendee-3'],
      });

      expect(result).toEqual({
        sent: 1,
        failed: [
          {
            id: 'attendee-2',
            reason: 'Rate limited (1 email per minute)',
          },
          {
            id: 'attendee-3',
            reason: 'Failed to send email',
          },
        ],
      });
    });
  });
});
