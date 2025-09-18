import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../app.module';
import { PrismaService } from '../prisma.service';

describe('AuthController (e2e) - Jest', () => {
  let app: INestApplication;
  let prismaService: PrismaService;

  beforeAll(async () => {
    // Set DEV_EXPOSE_OTP for testing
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
    
    // Create test event and attendees
    const event = await prismaService.event.create({
      data: {
        name: 'Brevo Annual Off-site 2025',
        description: 'Annual company off-site event for 2025',
        startDate: new Date('2025-06-15T09:00:00Z'),
        endDate: new Date('2025-06-17T18:00:00Z'),
        timezone: 'Europe/Paris',
      },
    });

    await prismaService.eventAttendee.createMany({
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
  });

  afterAll(async () => {
    await app.close();
  });

  it('should check email invitation status', () => {
    return request(app.getHttpServer())
      .post('/auth/check-email')
      .send({ email: 'alice@brevo.com' })
      .expect(200)
      .expect({ invited: true });
  });

  it('should return false for unknown email', () => {
    return request(app.getHttpServer())
      .post('/auth/check-email')
      .send({ email: 'unknown@test.com' })
      .expect(200)
      .expect({ invited: false });
  });

  it('should include debugCode in request-otp response when DEV_EXPOSE_OTP=true', async () => {
    const response = await request(app.getHttpServer())
      .post('/auth/request-otp')
      .send({ email: 'alice@brevo.com' })
      .expect(200);

    expect(response.body.ok).toBe(true);
    expect(response.body.debugCode).toBeDefined();
    expect(response.body.debugCode).toMatch(/^\d{6}$/);
  });

  it('should include debugCode in resend-otp response when DEV_EXPOSE_OTP=true', async () => {
    // Use a different email to avoid cooldown from previous test
    const response = await request(app.getHttpServer())
      .post('/auth/resend-otp')
      .send({ email: 'bob@brevo.com' })
      .expect(200);

    expect(response.body.ok).toBe(true);
    expect(response.body.debugCode).toBeDefined();
    expect(response.body.debugCode).toMatch(/^\d{6}$/);
  });

  it('should NOT include debugCode when DEV_EXPOSE_OTP is not set', async () => {
    // Temporarily disable DEV_EXPOSE_OTP
    const originalValue = process.env.DEV_EXPOSE_OTP;
    delete process.env.DEV_EXPOSE_OTP;
    
    // Need to restart app to pick up new env var
    await app.close();
    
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
    
    const response = await request(app.getHttpServer())
      .post('/auth/request-otp')
      .send({ email: 'alice@brevo.com' })
      .expect(200);

    expect(response.body.ok).toBe(true);
    expect(response.body.debugCode).toBeUndefined();
    
    // Restore original value
    process.env.DEV_EXPOSE_OTP = originalValue;
  });
});
