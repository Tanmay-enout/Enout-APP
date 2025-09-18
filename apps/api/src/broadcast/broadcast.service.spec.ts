import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException, BadRequestException } from '@nestjs/common';
import { BroadcastService } from './broadcast.service';
import { PrismaService } from '../prisma.service';
import { EmailService } from '../auth/email.service';
import { StorageService } from './storage.service';
import { CreateMessageDto } from './dto/create-message.dto';
import { UpdateMessageDto } from './dto/update-message.dto';
import { SendMessageDto } from './dto/send-message.dto';
import { MessageStatus } from './dto/message-query.dto';
import { AttachFileDto } from './dto/attach-file.dto';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

describe('BroadcastService', () => {
  let service: BroadcastService;
  let prismaService: PrismaService;
  let emailService: EmailService;
  let storageService: StorageService;

  const mockPrismaService = {
    event: {
      findUnique: vi.fn(),
    },
    message: {
      create: vi.fn(),
      findFirst: vi.fn(),
      findUnique: vi.fn(),
      findMany: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
      count: vi.fn(),
    },
    messageRecipient: {
      create: vi.fn(),
      update: vi.fn(),
      deleteMany: vi.fn(),
    },
    messageAttachment: {
      create: vi.fn(),
      findFirst: vi.fn(),
      delete: vi.fn(),
      deleteMany: vi.fn(),
      createMany: vi.fn(),
    },
    eventAttendee: {
      findMany: vi.fn(),
    },
  };

  const mockEmailService = {
    isSmtpConfigured: vi.fn(),
  };

  const mockStorageService = {
    generatePresignedUpload: vi.fn(),
    generatePresignedDownload: vi.fn(),
    isStorageAvailable: vi.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BroadcastService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
        {
          provide: EmailService,
          useValue: mockEmailService,
        },
        {
          provide: StorageService,
          useValue: mockStorageService,
        },
      ],
    }).compile();

    service = module.get<BroadcastService>(BroadcastService);
    prismaService = module.get<PrismaService>(PrismaService);
    emailService = module.get<EmailService>(EmailService);
    storageService = module.get<StorageService>(StorageService);
    
    // Mock the transporter initialization
    (service as any).transporter = {
      sendMail: vi.fn(),
    };
    
    // Ensure the service has the mocked dependencies
    (service as any).prisma = mockPrismaService;
    (service as any).emailService = mockEmailService;
    (service as any).storageService = mockStorageService;
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('createDraft', () => {
    const eventId = 'event-1';
    const createdBy = 'user-1';
    const createMessageDto: CreateMessageDto = {
      subject: 'Test Subject',
      body: 'Test Body',
      attachments: [
        {
          filename: 'test.pdf',
          mimeType: 'application/pdf',
          sizeBytes: 1024,
          storageKey: 'attachments/test.pdf',
        },
      ],
    };

    it('should create a draft message successfully', async () => {
      const mockEvent = { id: eventId, name: 'Test Event' };
      const mockMessage = {
        id: 'message-1',
        eventId,
        subject: createMessageDto.subject,
        body: createMessageDto.body,
        status: MessageStatus.DRAFT,
        createdBy,
        createdAt: new Date(),
        updatedAt: new Date(),
        recipients: [],
        attachments: createMessageDto.attachments,
      };

      mockPrismaService.event.findUnique.mockResolvedValue(mockEvent);
      mockPrismaService.message.create.mockResolvedValue(mockMessage);

      const result = await service.createDraft(eventId, createMessageDto, createdBy);

      expect(mockPrismaService.event.findUnique).toHaveBeenCalledWith({
        where: { id: eventId },
      });
      expect(mockPrismaService.message.create).toHaveBeenCalledWith({
        data: {
          eventId,
          subject: createMessageDto.subject,
          body: createMessageDto.body,
          status: MessageStatus.DRAFT,
          createdBy,
          attachments: {
            create: createMessageDto.attachments,
          },
        },
        include: {
          recipients: {
            include: {
              attendee: {
                select: {
                  id: true,
                  inviteEmail: true,
                  firstName: true,
                  lastName: true,
                },
              },
            },
          },
          attachments: true,
        },
      });
      expect(result.id).toBe('message-1');
      expect(result.status).toBe(MessageStatus.DRAFT);
    });

    it('should throw NotFoundException when event does not exist', async () => {
      mockPrismaService.event.findUnique.mockResolvedValue(null);

      await expect(
        service.createDraft(eventId, createMessageDto, createdBy),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('updateDraft', () => {
    const eventId = 'event-1';
    const messageId = 'message-1';
    const updateMessageDto: UpdateMessageDto = {
      subject: 'Updated Subject',
      body: 'Updated Body',
    };

    it('should update a draft message successfully', async () => {
      const mockExistingMessage = {
        id: messageId,
        eventId,
        status: MessageStatus.DRAFT,
      };
      const mockUpdatedMessage = {
        id: messageId,
        eventId,
        subject: updateMessageDto.subject,
        body: updateMessageDto.body,
        status: MessageStatus.DRAFT,
        createdBy: 'user-1',
        createdAt: new Date(),
        updatedAt: new Date(),
        recipients: [],
        attachments: [],
      };

      mockPrismaService.message.findFirst.mockResolvedValue(mockExistingMessage);
      mockPrismaService.message.update.mockResolvedValue(mockUpdatedMessage);

      const result = await service.updateDraft(eventId, messageId, updateMessageDto);

      expect(mockPrismaService.message.findFirst).toHaveBeenCalledWith({
        where: {
          id: messageId,
          eventId,
          status: MessageStatus.DRAFT,
        },
      });
      expect(mockPrismaService.message.update).toHaveBeenCalledWith({
        where: { id: messageId },
        data: {
          subject: updateMessageDto.subject,
          body: updateMessageDto.body,
          updatedAt: expect.any(Date),
        },
        include: {
          recipients: {
            include: {
              attendee: {
                select: {
                  id: true,
                  inviteEmail: true,
                  firstName: true,
                  lastName: true,
                },
              },
            },
          },
          attachments: true,
        },
      });
      expect(result.subject).toBe(updateMessageDto.subject);
    });

    it('should throw NotFoundException when draft message does not exist', async () => {
      mockPrismaService.message.findFirst.mockResolvedValue(null);

      await expect(
        service.updateDraft(eventId, messageId, updateMessageDto),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('deleteDraft', () => {
    const eventId = 'event-1';
    const messageId = 'message-1';

    it('should delete a draft message successfully', async () => {
      const mockMessage = {
        id: messageId,
        eventId,
        status: MessageStatus.DRAFT,
      };

      mockPrismaService.message.findFirst.mockResolvedValue(mockMessage);
      mockPrismaService.message.delete.mockResolvedValue(mockMessage);

      await service.deleteDraft(eventId, messageId);

      expect(mockPrismaService.message.findFirst).toHaveBeenCalledWith({
        where: {
          id: messageId,
          eventId,
          status: MessageStatus.DRAFT,
        },
      });
      expect(mockPrismaService.message.delete).toHaveBeenCalledWith({
        where: { id: messageId },
      });
    });

    it('should throw NotFoundException when draft message does not exist', async () => {
      mockPrismaService.message.findFirst.mockResolvedValue(null);

      await expect(service.deleteDraft(eventId, messageId)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('listMessages', () => {
    const eventId = 'event-1';
    const query = {
      status: MessageStatus.DRAFT,
      page: 1,
      pageSize: 20,
      sort: 'createdAt' as const,
      order: 'desc' as const,
    };

    it('should list messages with pagination', async () => {
      const mockEvent = { id: eventId, name: 'Test Event' };
      const mockMessages = [
        {
          id: 'message-1',
          eventId,
          subject: 'Test Subject',
          body: 'Test Body',
          status: MessageStatus.DRAFT,
          createdBy: 'user-1',
          createdAt: new Date(),
          updatedAt: new Date(),
          recipients: [],
          attachments: [],
        },
      ];
      const total = 1;

      mockPrismaService.event.findUnique.mockResolvedValue(mockEvent);
      mockPrismaService.message.findMany.mockResolvedValue(mockMessages);
      mockPrismaService.message.count.mockResolvedValue(total);

      const result = await service.listMessages(eventId, query);

      expect(mockPrismaService.event.findUnique).toHaveBeenCalledWith({
        where: { id: eventId },
      });
      expect(mockPrismaService.message.findMany).toHaveBeenCalledWith({
        where: {
          eventId,
          status: MessageStatus.DRAFT,
        },
        orderBy: { createdAt: 'desc' },
        skip: 0,
        take: 20,
        include: {
          recipients: {
            include: {
              attendee: {
                select: {
                  id: true,
                  inviteEmail: true,
                  firstName: true,
                  lastName: true,
                },
              },
            },
          },
          attachments: true,
        },
      });
      expect(result.data).toHaveLength(1);
      expect(result.total).toBe(1);
      expect(result.page).toBe(1);
      expect(result.pageSize).toBe(20);
    });

    it('should throw NotFoundException when event does not exist', async () => {
      mockPrismaService.event.findUnique.mockResolvedValue(null);

      await expect(service.listMessages(eventId, query)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('getMessage', () => {
    const eventId = 'event-1';
    const messageId = 'message-1';

    it('should get a message successfully', async () => {
      const mockMessage = {
        id: messageId,
        eventId,
        subject: 'Test Subject',
        body: 'Test Body',
        status: MessageStatus.SENT,
        createdBy: 'user-1',
        createdAt: new Date(),
        updatedAt: new Date(),
        recipients: [],
        attachments: [],
      };

      mockPrismaService.message.findFirst.mockResolvedValue(mockMessage);

      const result = await service.getMessage(eventId, messageId);

      expect(mockPrismaService.message.findFirst).toHaveBeenCalledWith({
        where: {
          id: messageId,
          eventId,
        },
        include: {
          recipients: {
            include: {
              attendee: {
                select: {
                  id: true,
                  inviteEmail: true,
                  firstName: true,
                  lastName: true,
                },
              },
            },
          },
          attachments: true,
        },
      });
      expect(result.id).toBe(messageId);
    });

    it('should throw NotFoundException when message does not exist', async () => {
      mockPrismaService.message.findFirst.mockResolvedValue(null);

      await expect(service.getMessage(eventId, messageId)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('sendMessage', () => {
    const eventId = 'event-1';
    const messageId = 'message-1';
    const sendMessageDto: SendMessageDto = {
      attendeeIds: ['attendee-1', 'attendee-2'],
    };

    it('should send message successfully', async () => {
      const mockMessage = {
        id: messageId,
        eventId,
        subject: 'Test Subject',
        body: 'Test Body',
        status: MessageStatus.DRAFT,
      };
      const mockAttendees = [
        {
          id: 'attendee-1',
          inviteEmail: 'test1@example.com',
          firstName: 'John',
          lastName: 'Doe',
        },
        {
          id: 'attendee-2',
          inviteEmail: 'test2@example.com',
          firstName: 'Jane',
          lastName: 'Smith',
        },
      ];
      const mockRecipients = [
        {
          id: 'recipient-1',
          messageId,
          attendeeId: 'attendee-1',
          deliveryStatus: 'PENDING',
          attendee: mockAttendees[0],
        },
        {
          id: 'recipient-2',
          messageId,
          attendeeId: 'attendee-2',
          deliveryStatus: 'PENDING',
          attendee: mockAttendees[1],
        },
      ];

      mockPrismaService.message.findFirst.mockResolvedValue(mockMessage);
      mockPrismaService.eventAttendee.findMany.mockResolvedValue(mockAttendees);
      mockPrismaService.messageRecipient.create
        .mockResolvedValueOnce(mockRecipients[0])
        .mockResolvedValueOnce(mockRecipients[1]);
      mockPrismaService.message.update.mockResolvedValue({});
      mockPrismaService.messageRecipient.update.mockResolvedValue({});
      mockEmailService.isSmtpConfigured.mockReturnValue(true);

      // Mock the transporter
      const mockTransporter = {
        sendMail: vi.fn().mockResolvedValue({ messageId: 'test-message-id' }),
      };
      (service as any).transporter = mockTransporter;

      const result = await service.sendMessage(eventId, messageId, sendMessageDto);

      expect(mockPrismaService.message.findFirst).toHaveBeenCalledWith({
        where: {
          id: messageId,
          eventId,
          status: MessageStatus.DRAFT,
        },
      });
      expect(mockPrismaService.eventAttendee.findMany).toHaveBeenCalledWith({
        where: {
          id: { in: sendMessageDto.attendeeIds },
          eventId,
        },
      });
      expect(result.sent).toBe(2);
      expect(result.failed).toBe(0);
      expect(result.failures).toHaveLength(0);
    });

    it('should handle send failures', async () => {
      const mockMessage = {
        id: messageId,
        eventId,
        subject: 'Test Subject',
        body: 'Test Body',
        status: MessageStatus.DRAFT,
      };
      const mockAttendees = [
        {
          id: 'attendee-1',
          inviteEmail: 'test1@example.com',
          firstName: 'John',
          lastName: 'Doe',
        },
        {
          id: 'attendee-2',
          inviteEmail: 'test2@example.com',
          firstName: 'Jane',
          lastName: 'Smith',
        },
      ];
      const mockRecipient = {
        id: 'recipient-1',
        messageId,
        attendeeId: 'attendee-1',
        deliveryStatus: 'PENDING',
        attendee: mockAttendees[0],
      };

      mockPrismaService.message.findFirst.mockResolvedValue(mockMessage);
      mockPrismaService.eventAttendee.findMany.mockResolvedValue(mockAttendees);
      mockPrismaService.messageRecipient.create.mockResolvedValue(mockRecipient);
      mockPrismaService.message.update.mockResolvedValue({});
      mockPrismaService.messageRecipient.update.mockResolvedValue({});
      mockEmailService.isSmtpConfigured.mockReturnValue(true);

      // Mock the transporter to throw an error
      const mockTransporter = {
        sendMail: vi.fn().mockRejectedValue(new Error('SMTP Error')),
      };
      (service as any).transporter = mockTransporter;

      const result = await service.sendMessage(eventId, messageId, sendMessageDto);

      expect(result.sent).toBe(0);
      expect(result.failed).toBe(2);
      expect(result.failures).toHaveLength(2);
      expect(result.failures[0].error).toBe('Failed to send email');
    });

    it('should throw BadRequestException when attendee IDs are invalid', async () => {
      const mockMessage = {
        id: messageId,
        eventId,
        subject: 'Test Subject',
        body: 'Test Body',
        status: MessageStatus.DRAFT,
      };
      const mockAttendees = [
        {
          id: 'attendee-1',
          inviteEmail: 'test1@example.com',
        },
      ]; // Only one attendee found, but two were requested

      mockPrismaService.message.findFirst.mockResolvedValue(mockMessage);
      mockPrismaService.eventAttendee.findMany.mockResolvedValue(mockAttendees);

      await expect(
        service.sendMessage(eventId, messageId, sendMessageDto),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw NotFoundException when draft message does not exist', async () => {
      mockPrismaService.message.findFirst.mockResolvedValue(null);

      await expect(
        service.sendMessage(eventId, messageId, sendMessageDto),
      ).rejects.toThrow(NotFoundException);
    });

    it('should simulate sending when SMTP is not configured', async () => {
      const mockMessage = {
        id: messageId,
        eventId,
        subject: 'Test Subject',
        body: 'Test Body',
        status: MessageStatus.DRAFT,
      };
      const mockAttendees = [
        {
          id: 'attendee-1',
          inviteEmail: 'test1@example.com',
          firstName: 'John',
          lastName: 'Doe',
        },
        {
          id: 'attendee-2',
          inviteEmail: 'test2@example.com',
          firstName: 'Jane',
          lastName: 'Smith',
        },
      ];
      const mockRecipient = {
        id: 'recipient-1',
        messageId,
        attendeeId: 'attendee-1',
        deliveryStatus: 'PENDING',
        attendee: mockAttendees[0],
      };

      mockPrismaService.message.findFirst.mockResolvedValue(mockMessage);
      mockPrismaService.eventAttendee.findMany.mockResolvedValue(mockAttendees);
      mockPrismaService.messageRecipient.create.mockResolvedValue(mockRecipient);
      mockPrismaService.message.update.mockResolvedValue({});
      mockPrismaService.messageRecipient.update.mockResolvedValue({});
      mockEmailService.isSmtpConfigured.mockReturnValue(false);

      // Mock the stub transporter
      const mockTransporter = {
        sendMail: vi.fn().mockResolvedValue({ messageId: 'stub-message-id' }),
      };
      (service as any).transporter = mockTransporter;

      const result = await service.sendMessage(eventId, messageId, sendMessageDto);

      expect(result.sent).toBe(2);
      expect(result.failed).toBe(0);
      expect(result.simulated).toBe(true);
    });
  });

  describe('attachFileToDraft', () => {
    const eventId = 'event-1';
    const messageId = 'message-1';
    const attachFileDto: AttachFileDto = {
      filename: 'test.pdf',
      mimeType: 'application/pdf',
      sizeBytes: 1024,
      storageKey: 'messages/message-1/uuid-test.pdf',
    };

    it('should attach file to draft message successfully', async () => {
      const mockMessage = {
        id: messageId,
        eventId,
        status: MessageStatus.DRAFT,
      };
      const mockAttachment = {
        id: 'attachment-1',
        messageId,
        filename: attachFileDto.filename,
        mimeType: attachFileDto.mimeType,
        sizeBytes: attachFileDto.sizeBytes,
        storageKey: attachFileDto.storageKey,
        createdAt: new Date(),
      };

      mockPrismaService.message.findFirst.mockResolvedValue(mockMessage);
      mockPrismaService.messageAttachment.create.mockResolvedValue(mockAttachment);

      const result = await service.attachFileToDraft(eventId, messageId, attachFileDto);

      expect(mockPrismaService.message.findFirst).toHaveBeenCalledWith({
        where: {
          id: messageId,
          eventId,
          status: MessageStatus.DRAFT,
        },
      });
      expect(mockPrismaService.messageAttachment.create).toHaveBeenCalledWith({
        data: {
          messageId,
          filename: attachFileDto.filename,
          mimeType: attachFileDto.mimeType,
          sizeBytes: attachFileDto.sizeBytes,
          storageKey: attachFileDto.storageKey,
        },
      });
      expect(result.id).toBe('attachment-1');
      expect(result.filename).toBe(attachFileDto.filename);
    });

    it('should throw NotFoundException when draft message does not exist', async () => {
      mockPrismaService.message.findFirst.mockResolvedValue(null);

      await expect(
        service.attachFileToDraft(eventId, messageId, attachFileDto),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('removeAttachmentFromDraft', () => {
    const eventId = 'event-1';
    const messageId = 'message-1';
    const attachmentId = 'attachment-1';

    it('should remove attachment from draft message successfully', async () => {
      const mockMessage = {
        id: messageId,
        eventId,
        status: MessageStatus.DRAFT,
      };
      const mockAttachment = {
        id: attachmentId,
        messageId,
        filename: 'test.pdf',
      };

      mockPrismaService.message.findFirst.mockResolvedValue(mockMessage);
      mockPrismaService.messageAttachment.findFirst.mockResolvedValue(mockAttachment);
      mockPrismaService.messageAttachment.delete.mockResolvedValue(mockAttachment);

      await service.removeAttachmentFromDraft(eventId, messageId, attachmentId);

      expect(mockPrismaService.message.findFirst).toHaveBeenCalledWith({
        where: {
          id: messageId,
          eventId,
          status: MessageStatus.DRAFT,
        },
      });
      expect(mockPrismaService.messageAttachment.findFirst).toHaveBeenCalledWith({
        where: {
          id: attachmentId,
          messageId,
        },
      });
      expect(mockPrismaService.messageAttachment.delete).toHaveBeenCalledWith({
        where: { id: attachmentId },
      });
    });

    it('should throw NotFoundException when draft message does not exist', async () => {
      mockPrismaService.message.findFirst.mockResolvedValue(null);

      await expect(
        service.removeAttachmentFromDraft(eventId, messageId, attachmentId),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw NotFoundException when attachment does not exist', async () => {
      const mockMessage = {
        id: messageId,
        eventId,
        status: MessageStatus.DRAFT,
      };

      mockPrismaService.message.findFirst.mockResolvedValue(mockMessage);
      mockPrismaService.messageAttachment.findFirst.mockResolvedValue(null);

      await expect(
        service.removeAttachmentFromDraft(eventId, messageId, attachmentId),
      ).rejects.toThrow(NotFoundException);
    });
  });
});
