import 'reflect-metadata';
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../app.module';
import { PrismaService } from '../prisma.service';

async function seedEventData(prisma: PrismaService) {
  try {
    // Create test event
    const event = await prisma.event.create({
      data: {
        name: 'Brevo Annual Off-site 2025',
        description: 'Annual company off-site event for 2025',
        startDate: new Date('2025-06-15T09:00:00Z'),
        endDate: new Date('2025-06-17T18:00:00Z'),
        timezone: 'Europe/Paris',
      },
    });

    // Create test attendees
    await prisma.eventAttendee.createMany({
      data: [
        {
          eventId: event.id,
          inviteEmail: 'alice@brevo.com',
          status: 'invited',
        },
        {
          eventId: event.id,
          inviteEmail: 'bob@brevo.com',
          status: 'invited',
        },
      ],
    });

    console.log('✅ Event test data seeded');
  } catch (error) {
    console.warn('⚠️ Failed to seed event test data:', error.message);
  }
}

describe('EventsController (e2e)', () => {
  let app: INestApplication;
  let prismaService: PrismaService;

  beforeAll(async () => {
    try {
      // Set environment variables first
      process.env.NODE_ENV = 'test';
      process.env.DATABASE_URL = process.env.DATABASE_URL || "postgresql://enout:enout@localhost:5434/enout_test_db?schema=public";
      process.env.JWT_ACCESS_SECRET = process.env.JWT_ACCESS_SECRET || 'test_access_secret_change_me';
      process.env.JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'test_refresh_secret_change_me';
      process.env.EMAIL_FROM = process.env.EMAIL_FROM || 'no-reply@enout.test';
      process.env.SMTP_HOST = process.env.SMTP_HOST || 'localhost';
      process.env.SMTP_PORT = process.env.SMTP_PORT || '2525';
      
      const moduleFixture: TestingModule = await Test.createTestingModule({
        imports: [AppModule],
      }).compile();

      app = moduleFixture.createNestApplication();
      await app.init();

      prismaService = moduleFixture.get<PrismaService>(PrismaService);
      
      // Clean up and seed test data
      try {
        await prismaService.oTP.deleteMany({});
        await prismaService.refreshToken.deleteMany({});
        await prismaService.user.deleteMany({});
        await prismaService.eventAttendee.deleteMany({});
        await prismaService.event.deleteMany({});
      } catch (cleanupError) {
        console.warn('⚠️ Could not clean up test data:', cleanupError.message);
      }
      
      await seedEventData(prismaService);
    } catch (error) {
      console.error('Failed to initialize app:', error);
      throw error;
    }
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  it('/events (GET) should return seeded event', async () => {
    const response = await request(app.getHttpServer())
      .get('/events')
      .expect(200);

    expect(response.body).toBeDefined();
    expect(Array.isArray(response.body)).toBe(true);
    expect(response.body.length).toBeGreaterThan(0);
    
    const event = response.body.find((e: any) => e.name === 'Brevo Annual Off-site 2025');
    expect(event).toBeDefined();
    expect(event.timezone).toBe('Europe/Paris');
    expect(event.attendees).toBeDefined();
    expect(event.attendees.length).toBe(2);
  });
});
