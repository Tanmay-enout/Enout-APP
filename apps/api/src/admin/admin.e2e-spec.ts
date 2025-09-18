import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../app.module';
import { PrismaService } from '../prisma.service';

describe('Admin E2E Tests', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let adminAccessToken: string;

  beforeAll(async () => {
    // Set test environment variables
    process.env.NODE_ENV = 'test';
    process.env.DATABASE_URL = 'file:./test-admin-e2e.db';
    process.env.JWT_ACCESS_SECRET = 'test-admin-secret';
    process.env.ADMIN_EMAILS = 'admin@enout.local';
    process.env.DEV_EXPOSE_OTP = 'true';

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }));

    prisma = app.get<PrismaService>(PrismaService);

    await app.init();

    // Setup test database
    await setupTestDatabase();
  });

  afterAll(async () => {
    await teardownTestDatabase();
    if (app) {
      await app.close();
    }
  });

  async function setupTestDatabase() {
    // Clean database
    await prisma.roomAssignment.deleteMany();
    await prisma.room.deleteMany();
    await prisma.broadcastMessage.deleteMany();
    await prisma.message.deleteMany();
    await prisma.eventAttendee.deleteMany();
    await prisma.event.deleteMany();
    await prisma.refreshToken.deleteMany();
    await prisma.oTP.deleteMany();
    await prisma.user.deleteMany();

    // Seed admin user
    await prisma.user.create({
      data: {
        email: 'admin@enout.local',
        name: 'Admin User',
        role: 'ADMIN',
      },
    });
  }

  async function teardownTestDatabase() {
    // Clean up test data
    await prisma.roomAssignment.deleteMany();
    await prisma.room.deleteMany();
    await prisma.broadcastMessage.deleteMany();
    await prisma.message.deleteMany();
    await prisma.eventAttendee.deleteMany();
    await prisma.event.deleteMany();
    await prisma.refreshToken.deleteMany();
    await prisma.oTP.deleteMany();
    await prisma.user.deleteMany();
  }

  describe('Admin Authentication and Event Management Flow', () => {
    it('should complete admin OTP login → create event → list events flow', async () => {
      // Step 1: Request OTP for admin user
      const otpResponse = await request(app.getHttpServer())
        .post('/auth/request-otp')
        .send({ email: 'admin@enout.local' })
        .expect(200);

      expect(otpResponse.body.ok).toBe(true);
      expect(otpResponse.body.debugCode).toBeDefined();

      const debugCode = otpResponse.body.debugCode;

      // Step 2: Verify OTP and get admin token
      const verifyResponse = await request(app.getHttpServer())
        .post('/auth/verify-otp')
        .send({ 
          email: 'admin@enout.local', 
          code: debugCode 
        })
        .expect(200);

      expect(verifyResponse.body.accessToken).toBeDefined();
      expect(verifyResponse.body.refreshToken).toBeDefined();

      adminAccessToken = verifyResponse.body.accessToken;

      // Step 3: Verify admin user has correct role
      const meResponse = await request(app.getHttpServer())
        .get('/auth/me')
        .set('Authorization', `Bearer ${adminAccessToken}`)
        .expect(200);

      expect(meResponse.body.email).toBe('admin@enout.local');
      expect(meResponse.body.id).toBeDefined();

      // Step 4: Create event using admin token
      const eventData = {
        name: 'Test Admin Event 2025',
        description: 'E2E test event created by admin',
        startDate: '2025-07-01T09:00:00.000Z',
        endDate: '2025-07-03T18:00:00.000Z',
        timezone: 'America/New_York',
      };

      const createEventResponse = await request(app.getHttpServer())
        .post('/admin/events')
        .set('Authorization', `Bearer ${adminAccessToken}`)
        .send(eventData)
        .expect(201);

      expect(createEventResponse.body.name).toBe(eventData.name);
      expect(createEventResponse.body.description).toBe(eventData.description);
      expect(createEventResponse.body.timezone).toBe(eventData.timezone);
      expect(createEventResponse.body.id).toBeDefined();

      const createdEventId = createEventResponse.body.id;

      // Step 5: List events and verify the created event is included
      const listEventsResponse = await request(app.getHttpServer())
        .get('/admin/events')
        .set('Authorization', `Bearer ${adminAccessToken}`)
        .expect(200);

      expect(Array.isArray(listEventsResponse.body)).toBe(true);
      expect(listEventsResponse.body.length).toBeGreaterThan(0);

      const createdEvent = listEventsResponse.body.find(
        (event: any) => event.id === createdEventId
      );

      expect(createdEvent).toBeDefined();
      expect(createdEvent.name).toBe(eventData.name);
      expect(createdEvent.description).toBe(eventData.description);
      expect(createdEvent.timezone).toBe(eventData.timezone);

      // Step 6: Verify ATTENDEE user cannot access admin routes
      // Create an attendee user and token
      const attendeeOtpResponse = await request(app.getHttpServer())
        .post('/auth/request-otp')
        .send({ email: 'attendee@example.com' })
        .expect(200);

      const attendeeVerifyResponse = await request(app.getHttpServer())
        .post('/auth/verify-otp')
        .send({ 
          email: 'attendee@example.com', 
          code: attendeeOtpResponse.body.debugCode 
        })
        .expect(200);

      const attendeeToken = attendeeVerifyResponse.body.accessToken;

      // Attendee should be blocked from admin routes
      await request(app.getHttpServer())
        .get('/admin/events')
        .set('Authorization', `Bearer ${attendeeToken}`)
        .expect(403); // Forbidden

      await request(app.getHttpServer())
        .post('/admin/events')
        .set('Authorization', `Bearer ${attendeeToken}`)
        .send(eventData)
        .expect(403); // Forbidden
    });
  });
});
