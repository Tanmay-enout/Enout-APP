import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../prisma.service';
import { CreateBroadcastMessageDto } from './dto/broadcast-message.dto';

@Injectable()
export class AdminMessagesService {
  private readonly logger = new Logger(AdminMessagesService.name);
  
  // In-memory storage for draft messages (as requested)
  private readonly drafts: Array<{
    id: string;
    subject: string;
    body: string;
    recipientIds: string[];
    attachments: string[];
    createdAt: string;
  }> = [];

  constructor(private prisma: PrismaService) {}

  async getSentMessages() {
    const messages = await this.prisma.broadcastMessage.findMany({
      orderBy: {
        sentAt: 'desc',
      },
    });

    return messages.map(message => ({
      ...message,
      recipientIds: JSON.parse(message.recipientIds),
      attachments: JSON.parse(message.attachments),
      sentAt: message.sentAt.toISOString(),
    }));
  }

  getDrafts() {
    return this.drafts.sort((a, b) => 
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  async createAndSendMessage(
    createMessageDto: CreateBroadcastMessageDto,
    adminUserId: string,
  ) {
    const { recipientIds, subject, body, attachments = [] } = createMessageDto;

    // Create the broadcast message record
    const broadcastMessage = await this.prisma.broadcastMessage.create({
      data: {
        subject,
        body,
        recipientIds: JSON.stringify(recipientIds),
        attachments: JSON.stringify(attachments),
        createdBy: adminUserId,
      },
    });

    // Create individual message records for each recipient
    const messagePromises = recipientIds.map(async (recipientId) => {
      try {
        // Create individual message for recipient
        await this.prisma.message.create({
          data: {
            id: `${broadcastMessage.id}_${recipientId}`,
            subject,
            body,
            read: false,
          },
        });

        // Log email sending (stub implementation)
        this.logger.log(`📧 Email sent to recipient ${recipientId}: "${subject}"`);
        
        return { recipientId, status: 'sent' };
      } catch (error) {
        this.logger.error(`Failed to send message to recipient ${recipientId}:`, error);
        return { recipientId, status: 'failed', error: error.message };
      }
    });

    const results = await Promise.all(messagePromises);

    return {
      broadcastMessage: {
        ...broadcastMessage,
        recipientIds: JSON.parse(broadcastMessage.recipientIds),
        attachments: JSON.parse(broadcastMessage.attachments),
        sentAt: broadcastMessage.sentAt.toISOString(),
      },
      deliveryResults: results,
      summary: {
        totalRecipients: recipientIds.length,
        sent: results.filter(r => r.status === 'sent').length,
        failed: results.filter(r => r.status === 'failed').length,
      },
    };
  }

  saveDraft(
    subject: string,
    body: string,
    recipientIds: string[],
    attachments: string[] = [],
  ) {
    const draft = {
      id: `draft_${Date.now()}`,
      subject,
      body,
      recipientIds,
      attachments,
      createdAt: new Date().toISOString(),
    };

    this.drafts.push(draft);
    this.logger.log(`📝 Draft saved: "${subject}"`);

    return draft;
  }

  deleteDraft(draftId: string) {
    const index = this.drafts.findIndex(draft => draft.id === draftId);
    if (index !== -1) {
      const deleted = this.drafts.splice(index, 1)[0];
      this.logger.log(`🗑️ Draft deleted: "${deleted.subject}"`);
      return { message: `Draft "${deleted.subject}" deleted successfully` };
    }
    return { message: 'Draft not found' };
  }
}
