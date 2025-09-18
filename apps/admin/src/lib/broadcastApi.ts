import { Broadcast, BroadcastRecipient } from './types';

// Mock storage - in a real app, this would be replaced with API calls
class BroadcastStorage {
  private storage: Broadcast[] = [];
  private recipients: BroadcastRecipient[] = [];

  // Initialize with some mock data
  constructor() {
    this.initializeMockData();
  }

  private initializeMockData() {
    // Mock sent broadcasts
    const sentBroadcasts: Broadcast[] = [
      {
        id: '1',
        subject: 'Welcome to the Event!',
        body: 'Dear {{guest.name}},\n\nWe are excited to have you join us for {{event.name}} starting on {{event.startDate}}.\n\nBest regards,\nThe Event Team',
        createdAt: '2024-01-15T10:00:00Z',
        sentAt: '2024-01-15T10:05:00Z',
        status: 'SENT',
        audience: {
          type: 'registered',
          tags: ['VIP'],
          roles: ['CEO', 'CTO']
        },
        deliveredCount: 45,
        failedCount: 2,
        totalCount: 47,
        attachments: []
      },
      {
        id: '2',
        subject: 'Schedule Update',
        body: 'Hello {{guest.name}},\n\nThere has been a minor change to the afternoon session. Please check the updated schedule.\n\nThank you!',
        createdAt: '2024-01-14T14:30:00Z',
        sentAt: '2024-01-14T14:35:00Z',
        status: 'SENT',
        audience: {
          type: 'all'
        },
        deliveredCount: 120,
        failedCount: 5,
        totalCount: 125,
        attachments: [{ name: 'schedule.pdf', url: '/files/schedule.pdf' }]
      },
      {
        id: '3',
        subject: 'Event Reminder',
        body: 'Hi {{guest.name}},\n\nThis is a friendly reminder that {{event.name}} starts tomorrow at 9:00 AM. We look forward to seeing you there!',
        createdAt: '2024-01-13T16:00:00Z',
        sentAt: '2024-01-13T16:05:00Z',
        status: 'PROCESSING',
        audience: {
          type: 'invited'
        },
        deliveredCount: 0,
        failedCount: 0,
        totalCount: 150,
        attachments: []
      }
    ];

    // Mock draft broadcasts
    const draftBroadcasts: Broadcast[] = [
      {
        id: '4',
        subject: 'Thank You Message',
        body: 'Dear {{guest.name}},\n\nThank you for attending {{event.name}}. We hope you had a wonderful time!\n\nBest regards,\nThe Event Team',
        createdAt: '2024-01-16T09:00:00Z',
        updatedAt: '2024-01-16T09:30:00Z',
        status: 'DRAFT',
        audience: {
          type: 'checked-in',
          tags: ['VIP', 'Speaker']
        },
        attachments: []
      },
      {
        id: '5',
        subject: 'Feedback Request',
        body: 'Hello {{guest.name}},\n\nWe would love to hear your feedback about {{event.name}}. Please take a moment to fill out our survey.\n\nThank you!',
        createdAt: '2024-01-15T15:00:00Z',
        updatedAt: '2024-01-15T15:45:00Z',
        status: 'DRAFT',
        audience: {
          type: 'all'
        },
        attachments: [{ name: 'survey.pdf', url: '/files/survey.pdf' }]
      }
    ];

    this.storage = [...sentBroadcasts, ...draftBroadcasts];

    // Mock recipients data
    this.recipients = [
      { id: '1', email: 'john@example.com', status: 'delivered', sentAt: '2024-01-15T10:05:30Z' },
      { id: '2', email: 'jane@example.com', status: 'delivered', sentAt: '2024-01-15T10:05:45Z' },
      { id: '3', email: 'bob@example.com', status: 'failed', sentAt: '2024-01-15T10:06:00Z', error: 'Invalid email address' },
      { id: '4', email: 'alice@example.com', status: 'delivered', sentAt: '2024-01-15T10:06:15Z' },
      { id: '5', email: 'charlie@example.com', status: 'delivered', sentAt: '2024-01-15T10:06:30Z' },
    ];
  }

  // Get all broadcasts
  getAll(): Broadcast[] {
    return [...this.storage];
  }

  // Get drafts
  getDrafts(): Broadcast[] {
    return this.storage.filter(b => b.status === 'DRAFT');
  }

  // Get sent broadcasts
  getSent(): Broadcast[] {
    return this.storage.filter(b => ['SENT', 'PROCESSING', 'FAILED', 'CANCELED'].includes(b.status));
  }

  // Get broadcast by ID
  getById(id: string): Broadcast | undefined {
    return this.storage.find(b => b.id === id);
  }

  // Create new broadcast
  create(broadcast: Omit<Broadcast, 'id' | 'createdAt'>): Broadcast {
    const newBroadcast: Broadcast = {
      ...broadcast,
      id: Date.now().toString(),
      createdAt: new Date().toISOString(),
    };
    this.storage.push(newBroadcast);
    return newBroadcast;
  }

  // Update broadcast
  update(id: string, updates: Partial<Broadcast>): Broadcast | undefined {
    const index = this.storage.findIndex(b => b.id === id);
    if (index === -1) return undefined;

    this.storage[index] = {
      ...this.storage[index],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    return this.storage[index];
  }

  // Delete broadcast
  delete(id: string): boolean {
    const index = this.storage.findIndex(b => b.id === id);
    if (index === -1) return false;
    this.storage.splice(index, 1);
    return true;
  }

  // Get recipients for a broadcast
  getRecipients(broadcastId: string): BroadcastRecipient[] {
    return this.recipients.filter(r => r.id.startsWith(broadcastId));
  }

  // Add recipients to a broadcast
  addRecipients(broadcastId: string, recipients: BroadcastRecipient[]): void {
    const newRecipients = recipients.map(r => ({
      ...r,
      id: `${broadcastId}-${r.id}`,
    }));
    this.recipients.push(...newRecipients);
  }

  // Export recipients to CSV
  exportRecipientsToCSV(broadcastId: string): string {
    const recipients = this.getRecipients(broadcastId);
    const headers = ['Email', 'Status', 'Sent At', 'Error'];
    const rows = recipients.map(r => [
      r.email,
      r.status,
      r.sentAt || '',
      r.error || ''
    ]);
    
    return [headers, ...rows].map(row => 
      row.map(cell => `"${cell}"`).join(',')
    ).join('\n');
  }
}

// Create singleton instance
const broadcastStorage = new BroadcastStorage();

// Broadcast API
export const broadcastApi = {
  // Get all broadcasts
  getAll: async (): Promise<Broadcast[]> => {
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 100));
    return broadcastStorage.getAll();
  },

  // Get drafts
  getDrafts: async (): Promise<Broadcast[]> => {
    await new Promise(resolve => setTimeout(resolve, 100));
    return broadcastStorage.getDrafts();
  },

  // Get sent broadcasts
  getSent: async (): Promise<Broadcast[]> => {
    await new Promise(resolve => setTimeout(resolve, 100));
    return broadcastStorage.getSent();
  },

  // Get broadcast by ID
  getById: async (id: string): Promise<Broadcast | undefined> => {
    await new Promise(resolve => setTimeout(resolve, 100));
    return broadcastStorage.getById(id);
  },

  // Create broadcast
  create: async (broadcast: Omit<Broadcast, 'id' | 'createdAt'>): Promise<Broadcast> => {
    await new Promise(resolve => setTimeout(resolve, 200));
    return broadcastStorage.create(broadcast);
  },

  // Update broadcast
  update: async (id: string, updates: Partial<Broadcast>): Promise<Broadcast | undefined> => {
    await new Promise(resolve => setTimeout(resolve, 200));
    return broadcastStorage.update(id, updates);
  },

  // Delete broadcast
  delete: async (id: string): Promise<boolean> => {
    await new Promise(resolve => setTimeout(resolve, 200));
    return broadcastStorage.delete(id);
  },

  // Get recipients
  getRecipients: async (broadcastId: string): Promise<BroadcastRecipient[]> => {
    await new Promise(resolve => setTimeout(resolve, 100));
    return broadcastStorage.getRecipients(broadcastId);
  },

  // Send broadcast
  send: async (id: string): Promise<Broadcast | undefined> => {
    await new Promise(resolve => setTimeout(resolve, 500));
    const broadcast = broadcastStorage.getById(id);
    if (!broadcast) return undefined;

    // Update status to SENT and add mock recipients
    const updatedBroadcast = broadcastStorage.update(id, {
      status: 'SENT',
      sentAt: new Date().toISOString(),
      deliveredCount: Math.floor(Math.random() * 50) + 20,
      failedCount: Math.floor(Math.random() * 5),
      totalCount: Math.floor(Math.random() * 50) + 25,
    });

    // Add mock recipients
    if (updatedBroadcast) {
      const mockRecipients: BroadcastRecipient[] = Array.from({ length: 10 }, (_, i) => ({
        id: `${i + 1}`,
        email: `guest${i + 1}@example.com`,
        status: Math.random() > 0.1 ? 'delivered' : 'failed',
        sentAt: new Date().toISOString(),
        error: Math.random() > 0.9 ? 'Invalid email address' : undefined,
      }));
      broadcastStorage.addRecipients(id, mockRecipients);
    }

    return updatedBroadcast;
  },

  // Export recipients to CSV
  exportRecipientsToCSV: async (broadcastId: string): Promise<string> => {
    await new Promise(resolve => setTimeout(resolve, 100));
    return broadcastStorage.exportRecipientsToCSV(broadcastId);
  },
};
