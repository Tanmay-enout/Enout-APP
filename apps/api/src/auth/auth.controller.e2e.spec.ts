import 'reflect-metadata';
import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../app.module';
import { PrismaService } from '../prisma.service';

async function seedTestData(prisma: PrismaService) {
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

    console.log('✅ Test data seeded');
  } catch (error) {
    console.warn('⚠️ Failed to seed test data:', error.message);
  }
}

describe('AuthController (e2e)', () => {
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
      app.useGlobalPipes(new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }));
      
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
      
      await seedTestData(prismaService);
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

  beforeEach(async () => {
    try {
      // Clean up test data
      await prismaService.oTP.deleteMany({
        where: { email: { contains: '@test.com' } },
      });
      await prismaService.user.deleteMany({
        where: { email: { contains: '@test.com' } },
      });
    } catch (error) {
      console.warn('⚠️ Failed to clean test data:', error.message);
    }
  });

  describe('Happy Path Flow', () => {
    it('should complete full auth flow: request-otp -> verify-otp -> /auth/me', async () => {
      const testEmail = 'alice@brevo.com'; // This should be seeded

      // 1. Request OTP
      const requestOtpResponse = await request(app.getHttpServer())
        .post('/auth/request-otp')
        .send({ email: testEmail })
        .expect(200);

      expect(requestOtpResponse.body).toEqual({ ok: true });

      // 2. Get the OTP code from database (for testing)
      const otpRecord = await prismaService.oTP.findFirst({
        where: { email: testEmail },
        orderBy: { createdAt: 'desc' },
      });

      expect(otpRecord).toBeDefined();
      expect(otpRecord!.email).toBe(testEmail);

      // We can't get the plain code from the hash, so let's create a test scenario
      // where we know the code. For e2e testing, we'll use a different approach:
      // Generate a known OTP and hash it manually
      const testCode = '123456';
      const bcrypt = require('bcrypt');
      const testHash = await bcrypt.hash(testCode, 10);

      // Update the OTP record with our known hash
      await prismaService.oTP.update({
        where: { id: otpRecord!.id },
        data: { hash: testHash },
      });

      // 3. Verify OTP
      const verifyResponse = await request(app.getHttpServer())
        .post('/auth/verify-otp')
        .send({ email: testEmail, code: testCode })
        .expect(200);

      expect(verifyResponse.body).toHaveProperty('accessToken');
      expect(verifyResponse.body).toHaveProperty('refreshToken');
      expect(verifyResponse.body).toHaveProperty('user');
      expect(verifyResponse.body.user.email).toBe(testEmail);
      expect(verifyResponse.body.user.role).toBe('ATTENDEE');

      const { accessToken } = verifyResponse.body;

      // 4. Use access token to get current user
      const meResponse = await request(app.getHttpServer())
        .get('/auth/me')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(meResponse.body.email).toBe(testEmail);
      expect(meResponse.body.role).toBe('ATTENDEE');
      expect(meResponse.body).toHaveProperty('id');
      expect(meResponse.body).toHaveProperty('createdAt');
    });
  });

  describe('Unknown Email Flow', () => {
    it('should handle request-otp for unknown email gracefully but verify-otp should fail', async () => {
      const unknownEmail = 'unknown@test.com';

      // 1. Request OTP for unknown email
      const requestResponse = await request(app.getHttpServer())
        .post('/auth/request-otp')
        .send({ email: unknownEmail })
        .expect(200);

      expect(requestResponse.body).toEqual({ ok: true });

      // 2. Verify that no OTP was actually created
      const otpRecord = await prismaService.oTP.findFirst({
        where: { email: unknownEmail },
      });

      expect(otpRecord).toBeNull();

      // 3. Try to verify with any code - should fail
      await request(app.getHttpServer())
        .post('/auth/verify-otp')
        .send({ email: unknownEmail, code: '123456' })
        .expect(401);
    });
  });

  describe('Validation Tests', () => {
    it('should validate email format in request-otp', async () => {
      await request(app.getHttpServer())
        .post('/auth/request-otp')
        .send({ email: 'invalid-email' })
        .expect(400);
    });

    it('should validate code length in verify-otp', async () => {
      await request(app.getHttpServer())
        .post('/auth/verify-otp')
        .send({ email: 'test@example.com', code: '123' }) // Too short
        .expect(400);

      await request(app.getHttpServer())
        .post('/auth/verify-otp')
        .send({ email: 'test@example.com', code: '1234567' }) // Too long
        .expect(400);
    });

    it('should require authentication for /auth/me', async () => {
      await request(app.getHttpServer())
        .get('/auth/me')
        .expect(401);
    });
  });

  describe('Check Email Endpoint', () => {
    it('should return invited: true for seeded attendee email', async () => {
      const response = await request(app.getHttpServer())
        .post('/auth/check-email')
        .send({ email: 'alice@brevo.com' })
        .expect(200);

      expect(response.body).toEqual({ invited: true });
    });

    it('should return invited: false for unknown email', async () => {
      const response = await request(app.getHttpServer())
        .post('/auth/check-email')
        .send({ email: 'unknown@test.com' })
        .expect(200);

      expect(response.body).toEqual({ invited: false });
    });
  });
});
