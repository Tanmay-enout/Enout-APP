import { Injectable, NotFoundException, BadRequestException, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { EmailService } from '../auth/email.service';
import { StorageService } from './storage.service';
import { CreateMessageDto } from './dto/create-message.dto';
import { UpdateMessageDto } from './dto/update-message.dto';
import { SendMessageDto } from './dto/send-message.dto';
import { MessageQueryDto, MessageStatus, MessageSortField, SortOrder } from './dto/message-query.dto';
import { 
  MessageDto, 
  MessageListResponseDto, 
  SendMessageResponseDto,
  MessageRecipientDto,
  MessageAttachmentDto 
} from './dto/message-response.dto';
import { AttachFileDto } from './dto/attach-file.dto';
import * as nodemailer from 'nodemailer';

@Injectable()
export class BroadcastService {
  private readonly logger = new Logger(BroadcastService.name);
  private transporter: nodemailer.Transporter;

  constructor(
    private prisma: PrismaService,
    private emailService: EmailService,
    private storageService: StorageService,
  ) {
    // Initialize transporter after a short delay to allow for dependency injection in tests
    setTimeout(() => this.initializeTransporter(), 0);
  }

  private initializeTransporter(): void {
    if (!this.emailService) {
      // In test environment, skip initialization
      this.transporter = {
        sendMail: async () => ({ messageId: 'test-message-id' }),
      } as nodemailer.Transporter;
      return;
    }
    
    const isSmtpConfigured = this.emailService.isSmtpConfigured();
    
    if (isSmtpConfigured) {
      this.transporter = nodemailer.createTransporter({
        host: process.env.SMTP_HOST || 'localhost',
        port: parseInt(process.env.SMTP_PORT || '1025'),
        secure: false,
        auth:
          process.env.SMTP_USER && process.env.SMTP_PASS
            ? {
                user: process.env.SMTP_USER,
                pass: process.env.SMTP_PASS,
              }
            : undefined,
      });
    } else {
      // Create a stub transporter for development
      this.transporter = {
        sendMail: async (mailOptions) => {
          this.logger.log(`[STUB] Would send email to ${mailOptions.to}: ${mailOptions.subject}`);
          return { messageId: 'stub-message-id', response: 'stub response' };
        },
      } as nodemailer.Transporter;
    }
  }

  async createDraft(
    eventId: string,
    createMessageDto: CreateMessageDto,
    createdBy: string,
  ): Promise<MessageDto> {
    // Verify event exists
    const event = await this.prisma.event.findUnique({
      where: { id: eventId },
    });

    if (!event) {
      throw new NotFoundException(`Event with ID ${eventId} not found`);
    }

    const message = await this.prisma.message.create({
      data: {
        eventId,
        subject: createMessageDto.subject,
        body: createMessageDto.body,
        status: MessageStatus.DRAFT,
        createdBy,
        attachments: {
          create: createMessageDto.attachments || [],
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

    return this.mapMessageToDto(message);
  }

  async updateDraft(
    eventId: string,
    messageId: string,
    updateMessageDto: UpdateMessageDto,
  ): Promise<MessageDto> {
    // Verify message exists and is a draft
    const existingMessage = await this.prisma.message.findFirst({
      where: {
        id: messageId,
        eventId,
        status: MessageStatus.DRAFT,
      },
    });

    if (!existingMessage) {
      throw new NotFoundException(`Draft message with ID ${messageId} not found`);
    }

    // Update message
    const message = await this.prisma.message.update({
      where: { id: messageId },
      data: {
        ...(updateMessageDto.subject && { subject: updateMessageDto.subject }),
        ...(updateMessageDto.body && { body: updateMessageDto.body }),
        updatedAt: new Date(),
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

    // Update attachments if provided
    if (updateMessageDto.attachments !== undefined) {
      // Delete existing attachments
      await this.prisma.messageAttachment.deleteMany({
        where: { messageId },
      });

      // Create new attachments
      if (updateMessageDto.attachments.length > 0) {
        await this.prisma.messageAttachment.createMany({
          data: updateMessageDto.attachments.map(attachment => ({
            messageId,
            filename: attachment.filename,
            mimeType: attachment.mimeType,
            sizeBytes: attachment.sizeBytes,
            storageKey: attachment.storageKey,
          })),
        });
      }

      // Refetch with updated attachments
      const updatedMessage = await this.prisma.message.findUnique({
        where: { id: messageId },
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

      return this.mapMessageToDto(updatedMessage!);
    }

    return this.mapMessageToDto(message);
  }

  async deleteDraft(eventId: string, messageId: string): Promise<void> {
    const message = await this.prisma.message.findFirst({
      where: {
        id: messageId,
        eventId,
        status: MessageStatus.DRAFT,
      },
    });

    if (!message) {
      throw new NotFoundException(`Draft message with ID ${messageId} not found`);
    }

    await this.prisma.message.delete({
      where: { id: messageId },
    });
  }

  async listMessages(
    eventId: string,
    query: MessageQueryDto,
  ): Promise<MessageListResponseDto> {
    // Verify event exists
    const event = await this.prisma.event.findUnique({
      where: { id: eventId },
    });

    if (!event) {
      throw new NotFoundException(`Event with ID ${eventId} not found`);
    }

    const {
      status,
      search,
      page = 1,
      pageSize = 20,
      sort = MessageSortField.CREATED_AT,
      order = SortOrder.DESC,
    } = query;

    // Build where clause
    const where: any = {
      eventId,
    };

    if (status) {
      where.status = status;
    }

    if (search) {
      where.OR = [
        {
          subject: {
            contains: search,
            mode: 'insensitive',
          },
        },
        {
          body: {
            contains: search,
            mode: 'insensitive',
          },
        },
      ];
    }

    // Build orderBy clause
    let orderBy: any = {};
    switch (sort) {
      case MessageSortField.CREATED_AT:
        orderBy = { createdAt: order };
        break;
      case MessageSortField.UPDATED_AT:
        orderBy = { updatedAt: order };
        break;
      case MessageSortField.SUBJECT:
        orderBy = { subject: order };
        break;
      case MessageSortField.STATUS:
        orderBy = { status: order };
        break;
      default:
        orderBy = { createdAt: order };
    }

    // Calculate pagination
    const skip = (page - 1) * pageSize;

    // Execute queries in parallel
    const [messages, total] = await Promise.all([
      this.prisma.message.findMany({
        where,
        orderBy,
        skip,
        take: pageSize,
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
      }),
      this.prisma.message.count({ where }),
    ]);

    const data = messages.map(message => this.mapMessageToDto(message));
    const totalPages = Math.ceil(total / pageSize);

    return {
      data,
      total,
      page,
      pageSize,
      totalPages,
    };
  }

  async getMessage(eventId: string, messageId: string): Promise<MessageDto> {
    const message = await this.prisma.message.findFirst({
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

    if (!message) {
      throw new NotFoundException(`Message with ID ${messageId} not found`);
    }

    return this.mapMessageToDto(message);
  }

  async sendMessage(
    eventId: string,
    messageId: string,
    sendMessageDto: SendMessageDto,
  ): Promise<SendMessageResponseDto> {
    // Verify message exists and is a draft
    const message = await this.prisma.message.findFirst({
      where: {
        id: messageId,
        eventId,
        status: MessageStatus.DRAFT,
      },
    });

    if (!message) {
      throw new NotFoundException(`Draft message with ID ${messageId} not found`);
    }

    // Verify all attendees exist and belong to the event
    const attendees = await this.prisma.eventAttendee.findMany({
      where: {
        id: { in: sendMessageDto.attendeeIds },
        eventId,
      },
    });

    if (attendees.length !== sendMessageDto.attendeeIds.length) {
      throw new BadRequestException('One or more attendee IDs are invalid or do not belong to this event');
    }

    // Create message recipients
    const recipients = await Promise.all(
      sendMessageDto.attendeeIds.map(attendeeId =>
        this.prisma.messageRecipient.create({
          data: {
            messageId,
            attendeeId,
            deliveryStatus: 'PENDING',
          },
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
        })
      )
    );

    // Update message status to SENT
    await this.prisma.message.update({
      where: { id: messageId },
      data: { status: MessageStatus.SENT },
    });

    const response: SendMessageResponseDto = {
      sent: 0,
      failed: 0,
      failures: [],
    };

    const isSmtpConfigured = this.emailService.isSmtpConfigured();
    if (!isSmtpConfigured) {
      response.simulated = true;
    }

    // Send emails to each recipient
    for (const recipient of recipients) {
      try {
        const emailSent = await this.sendEmailToRecipient(message, recipient.attendee);
        
        if (emailSent) {
          await this.prisma.messageRecipient.update({
            where: { id: recipient.id },
            data: {
              deliveryStatus: 'SENT',
              sentAt: new Date(),
            },
          });
          response.sent++;
        } else {
          await this.prisma.messageRecipient.update({
            where: { id: recipient.id },
            data: {
              deliveryStatus: 'FAILED',
              errorText: 'Failed to send email',
            },
          });
          response.failed++;
          response.failures.push({
            attendeeId: recipient.attendeeId,
            error: 'Failed to send email',
          });
        }
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        
        await this.prisma.messageRecipient.update({
          where: { id: recipient.id },
          data: {
            deliveryStatus: 'FAILED',
            errorText: errorMessage,
          },
        });
        
        response.failed++;
        response.failures.push({
          attendeeId: recipient.attendeeId,
          error: errorMessage,
        });
      }
    }

    // Update message status based on results
    if (response.failed > 0 && response.sent === 0) {
      await this.prisma.message.update({
        where: { id: messageId },
        data: { status: MessageStatus.FAILED },
      });
    }

    return response;
  }

  async attachFileToDraft(
    eventId: string,
    messageId: string,
    attachFileDto: AttachFileDto,
  ): Promise<MessageAttachmentDto> {
    // Verify message exists and is a draft
    const message = await this.prisma.message.findFirst({
      where: {
        id: messageId,
        eventId,
        status: MessageStatus.DRAFT,
      },
    });

    if (!message) {
      throw new NotFoundException(`Draft message with ID ${messageId} not found`);
    }

    // Create the attachment record
    const attachment = await this.prisma.messageAttachment.create({
      data: {
        messageId,
        filename: attachFileDto.filename,
        mimeType: attachFileDto.mimeType,
        sizeBytes: attachFileDto.sizeBytes,
        storageKey: attachFileDto.storageKey,
      },
    });

    return {
      id: attachment.id,
      filename: attachment.filename,
      mimeType: attachment.mimeType,
      sizeBytes: attachment.sizeBytes,
      storageKey: attachment.storageKey,
      createdAt: attachment.createdAt,
    };
  }

  async removeAttachmentFromDraft(
    eventId: string,
    messageId: string,
    attachmentId: string,
  ): Promise<void> {
    // Verify message exists and is a draft
    const message = await this.prisma.message.findFirst({
      where: {
        id: messageId,
        eventId,
        status: MessageStatus.DRAFT,
      },
    });

    if (!message) {
      throw new NotFoundException(`Draft message with ID ${messageId} not found`);
    }

    // Verify attachment exists and belongs to this message
    const attachment = await this.prisma.messageAttachment.findFirst({
      where: {
        id: attachmentId,
        messageId,
      },
    });

    if (!attachment) {
      throw new NotFoundException(`Attachment with ID ${attachmentId} not found`);
    }

    // Delete the attachment record
    await this.prisma.messageAttachment.delete({
      where: { id: attachmentId },
    });
  }

  private async sendEmailToRecipient(
    message: any,
    attendee: { inviteEmail: string; firstName?: string; lastName?: string },
  ): Promise<boolean> {
    try {
      const displayName = attendee.firstName 
        ? ` ${attendee.firstName}${attendee.lastName ? ` ${attendee.lastName}` : ''}`
        : '';

      const info = await this.transporter.sendMail({
        from: process.env.MAIL_FROM || 'Enout <no-reply@enout.local>',
        to: attendee.inviteEmail,
        subject: message.subject,
        text: message.body,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #333;">${message.subject}</h2>
            <p>Hello${displayName},</p>
            <div style="background: #f8f9fa; padding: 20px; border-radius: 8px; margin: 20px 0;">
              ${message.body.replace(/\n/g, '<br>')}
            </div>
            <p style="color: #666; font-size: 14px;">This is an automated message. Please do not reply to this email.</p>
            <p>Best regards,<br>The Enout Team</p>
          </div>
        `,
      });

      this.logger.log(`Message sent to ${attendee.inviteEmail}, messageId: ${info.messageId}`);
      return true;
    } catch (error) {
      this.logger.error(`Failed to send message to ${attendee.inviteEmail}:`, error);
      return false;
    }
  }

  private mapMessageToDto(message: any): MessageDto {
    return {
      id: message.id,
      eventId: message.eventId,
      subject: message.subject,
      body: message.body,
      status: message.status,
      createdBy: message.createdBy,
      createdAt: message.createdAt,
      updatedAt: message.updatedAt,
      recipients: message.recipients.map((recipient: any) => ({
        id: recipient.id,
        attendeeId: recipient.attendeeId,
        attendeeEmail: recipient.attendee.inviteEmail,
        attendeeFirstName: recipient.attendee.firstName,
        attendeeLastName: recipient.attendee.lastName,
        deliveryStatus: recipient.deliveryStatus,
        errorText: recipient.errorText,
        sentAt: recipient.sentAt,
        createdAt: recipient.createdAt,
        updatedAt: recipient.updatedAt,
      })),
      attachments: message.attachments.map((attachment: any) => ({
        id: attachment.id,
        filename: attachment.filename,
        mimeType: attachment.mimeType,
        sizeBytes: attachment.sizeBytes,
        storageKey: attachment.storageKey,
        createdAt: attachment.createdAt,
      })),
    };
  }
}
