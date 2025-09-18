import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma.service';

export interface MessageWithAttachments {
  id: string;
  subject: string;
  body: string;
  createdAt: string;
  read: boolean;
  attachments: { id: string; name: string; url: string }[];
}

@Injectable()
export class MessagesService {
  constructor(private prisma: PrismaService) {}

  async findAll(): Promise<MessageWithAttachments[]> {
    const messages = await this.prisma.message.findMany({
      orderBy: { createdAt: 'desc' },
    });

    // Add mock attachments for demo purposes
    return messages.map(message => ({
      ...message,
      createdAt: message.createdAt.toISOString(),
      attachments: this.getMockAttachments(message.id),
    }));
  }

  async findOne(id: string): Promise<MessageWithAttachments> {
    const message = await this.prisma.message.findUnique({
      where: { id },
    });

    if (!message) {
      throw new NotFoundException(`Message with ID "${id}" not found`);
    }

    return {
      ...message,
      createdAt: message.createdAt.toISOString(),
      attachments: this.getMockAttachments(message.id),
    };
  }

  private getMockAttachments(messageId: string) {
    // Mock attachments based on message ID
    const attachmentMap: Record<string, { id: string; name: string; url: string }[]> = {
      'msg_001': [
        {
          id: 'att_001',
          name: 'Event_Schedule.pdf',
          url: 'https://example.com/files/Event_Schedule.pdf'
        }
      ],
      'msg_002': [
        {
          id: 'att_002',
          name: 'Travel_Itinerary.pdf',
          url: 'https://example.com/files/Travel_Itinerary.pdf'
        },
        {
          id: 'att_003',
          name: 'Hotel_Booking.pdf',
          url: 'https://example.com/files/Hotel_Booking.pdf'
        }
      ],
      'msg_004': [
        {
          id: 'att_004',
          name: 'Activities_Guide.pdf',
          url: 'https://example.com/files/Activities_Guide.pdf'
        }
      ],
      'msg_005': [
        {
          id: 'att_005',
          name: 'Health_Guidelines.pdf',
          url: 'https://example.com/files/Health_Guidelines.pdf'
        },
        {
          id: 'att_006',
          name: 'Declaration_Form.pdf',
          url: 'https://example.com/files/Declaration_Form.pdf'
        }
      ],
    };

    return attachmentMap[messageId] || [];
  }
}