import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { PrismaService } from '../prisma.service';

describe('Prisma Integration', () => {
  let prismaService: PrismaService;

  beforeAll(async () => {
    prismaService = new PrismaService();
    await prismaService.onModuleInit();
  });

  afterAll(async () => {
    await prismaService.onModuleDestroy();
  });

  it('should connect to database and find seeded event', async () => {
    const events = await prismaService.event.findMany({
      where: {
        name: 'Brevo Annual Off-site 2025',
      },
      include: {
        attendees: true,
      },
    });

    expect(events).toBeDefined();
    expect(events.length).toBeGreaterThan(0);
    
    const event = events[0];
    expect(event.name).toBe('Brevo Annual Off-site 2025');
    expect(event.timezone).toBe('Europe/Paris');
    expect(event.attendees.length).toBeGreaterThanOrEqual(2);
  });
});
