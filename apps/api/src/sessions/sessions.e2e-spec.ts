import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../app.module';
import { PrismaService } from '../prisma.service';

describe('Sessions E2E Tests', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let adminAccessToken: string;
  let hrAccessToken: string;
  let attendeeAccessToken: string;
  let testEventId: string;

  beforeAll(async () => {
    // Set test environment variables
    process.env.NODE_ENV = 'test';
    process.env.DATABASE_URL = 'file:./test-sessions-e2e.db';
    process.env.JWT_ACCESS_SECRET = 'test-sessions-secret';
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

    // Setup test database and get tokens
    await setupTestDatabase();
    adminAccessToken = await getAdminToken();
    hrAccessToken = await getHrToken();
    attendeeAccessToken = await getAttendeeToken();
  });

  afterAll(async () => {
    await teardownTestDatabase();
    if (app) {
      await app.close();
    }
  });

  async function setupTestDatabase() {
    // Clean database - handle sessions table gracefully
    try {
      await prisma.session.deleteMany();
    } catch (error) {
      // Sessions table might not exist yet, that's okay
      console.log('ℹ️  Sessions table not found, will be created when needed');
    }
    
    await prisma.eventAttendee.deleteMany();
    await prisma.event.deleteMany();
    await prisma.user.deleteMany();
    await prisma.oTP.deleteMany();
    await prisma.refreshToken.deleteMany();

    // Create test event
    const event = await prisma.event.create({
      data: {
        name: 'Test Event for Sessions',
        description: 'Test event for sessions E2E tests',
        startDate: new Date('2025-06-15T09:00:00Z'),
        endDate: new Date('2025-06-17T18:00:00Z'),
        timezone: 'UTC',
      },
    });
    testEventId = event.id;

    // Create test users
    await prisma.user.create({
      data: {
        email: 'admin@enout.local',
        name: 'Admin User',
        role: 'ADMIN',
      },
    });

    await prisma.user.create({
      data: {
        email: 'hr@enout.local',
        name: 'HR User',
        role: 'HR',
      },
    });

    await prisma.user.create({
      data: {
        email: 'attendee@enout.local',
        name: 'Attendee User',
        role: 'ATTENDEE',
      },
    });
  }

  async function teardownTestDatabase() {
    try {
      try {
        await prisma.session.deleteMany();
      } catch (error) {
        // Sessions table might not exist, that's okay
      }
      await prisma.eventAttendee.deleteMany();
      await prisma.event.deleteMany();
      await prisma.user.deleteMany();
      await prisma.oTP.deleteMany();
      await prisma.refreshToken.deleteMany();
    } catch (error) {
      console.warn('⚠️ Could not clean up test data:', error.message);
    }
  }

  async function getAdminToken(): Promise<string> {
    const otpResponse = await request(app.getHttpServer())
      .post('/auth/request-otp')
      .send({ email: 'admin@enout.local' });

    const verifyResponse = await request(app.getHttpServer())
      .post('/auth/verify-otp')
      .send({ 
        email: 'admin@enout.local', 
        code: otpResponse.body.debugCode 
      });

    return verifyResponse.body.accessToken;
  }

  async function getHrToken(): Promise<string> {
    const otpResponse = await request(app.getHttpServer())
      .post('/auth/request-otp')
      .send({ email: 'hr@enout.local' });

    const verifyResponse = await request(app.getHttpServer())
      .post('/auth/verify-otp')
      .send({ 
        email: 'hr@enout.local', 
        code: otpResponse.body.debugCode 
      });

    return verifyResponse.body.accessToken;
  }

  async function getAttendeeToken(): Promise<string> {
    const otpResponse = await request(app.getHttpServer())
      .post('/auth/request-otp')
      .send({ email: 'attendee@enout.local' });

    const verifyResponse = await request(app.getHttpServer())
      .post('/auth/verify-otp')
      .send({ 
        email: 'attendee@enout.local', 
        code: otpResponse.body.debugCode 
      });

    return verifyResponse.body.accessToken;
  }

  describe('GET /events/:eventId/sessions', () => {
    it('should return 200 and empty array when no sessions exist', async () => {
      const response = await request(app.getHttpServer())
        .get(`/events/${testEventId}/sessions`)
        .expect(200);

      expect(response.body).toEqual([]);
    });

    it('should return 200 and list sessions when they exist', async () => {
      // Create a test session
      const session = await prisma.session.create({
        data: {
          eventId: testEventId,
          title: 'Test Session',
          description: 'Test session description',
          location: 'Test Room',
          startAt: new Date('2025-06-15T10:00:00Z'),
          endAt: new Date('2025-06-15T11:00:00Z'),
          createdByEmail: 'admin@enout.local',
        },
      });

      const response = await request(app.getHttpServer())
        .get(`/events/${testEventId}/sessions`)
        .expect(200);

      expect(response.body).toHaveLength(1);
      expect(response.body[0]).toMatchObject({
        id: session.id,
        eventId: testEventId,
        title: 'Test Session',
        description: 'Test session description',
        location: 'Test Room',
        createdByEmail: 'admin@enout.local',
      });
    });
  });

  describe('GET /events/:eventId/sessions/:id', () => {
    it('should return 200 and session details when found', async () => {
      const session = await prisma.session.create({
        data: {
          eventId: testEventId,
          title: 'Specific Session',
          startAt: new Date('2025-06-15T14:00:00Z'),
          endAt: new Date('2025-06-15T15:00:00Z'),
        },
      });

      const response = await request(app.getHttpServer())
        .get(`/events/${testEventId}/sessions/${session.id}`)
        .expect(200);

      expect(response.body).toMatchObject({
        id: session.id,
        eventId: testEventId,
        title: 'Specific Session',
      });
    });

    it('should return 404 when session not found', async () => {
      const nonExistentId = 'non-existent-session-id';
      
      await request(app.getHttpServer())
        .get(`/events/${testEventId}/sessions/${nonExistentId}`)
        .expect(404);
    });

    it('should return 404 when session exists but in different event', async () => {
      // Create another event
      const otherEvent = await prisma.event.create({
        data: {
          name: 'Other Event',
          startDate: new Date('2025-07-01T09:00:00Z'),
          endDate: new Date('2025-07-03T18:00:00Z'),
        },
      });

      const session = await prisma.session.create({
        data: {
          eventId: otherEvent.id,
          title: 'Session in Other Event',
          startAt: new Date('2025-07-01T10:00:00Z'),
          endAt: new Date('2025-07-01T11:00:00Z'),
        },
      });

      // Try to access session from other event
      await request(app.getHttpServer())
        .get(`/events/${testEventId}/sessions/${session.id}`)
        .expect(404);
    });
  });

  describe('POST /events/:eventId/sessions', () => {
    const createSessionDto = {
      title: 'New Test Session',
      description: 'A new test session',
      location: 'Conference Room A',
      startAt: '2025-06-15T16:00:00Z',
      endAt: '2025-06-15T17:00:00Z',
      createdByEmail: 'admin@enout.local',
    };

    it('should allow ADMIN to create session', async () => {
      const response = await request(app.getHttpServer())
        .post(`/events/${testEventId}/sessions`)
        .set('Authorization', `Bearer ${adminAccessToken}`)
        .send(createSessionDto)
        .expect(201);

      expect(response.body).toMatchObject({
        title: 'New Test Session',
        description: 'A new test session',
        location: 'Conference Room A',
        eventId: testEventId,
        createdByEmail: 'admin@enout.local',
      });
    });

    it('should allow HR to create session', async () => {
      const hrSessionDto = {
        ...createSessionDto,
        title: 'HR Created Session',
        startAt: '2025-06-15T18:00:00Z',
        endAt: '2025-06-15T19:00:00Z',
      };

      const response = await request(app.getHttpServer())
        .post(`/events/${testEventId}/sessions`)
        .set('Authorization', `Bearer ${hrAccessToken}`)
        .send(hrSessionDto)
        .expect(201);

      expect(response.body).toMatchObject({
        title: 'HR Created Session',
        eventId: testEventId,
      });
    });

    it('should deny ATTENDEE from creating session', async () => {
      await request(app.getHttpServer())
        .post(`/events/${testEventId}/sessions`)
        .set('Authorization', `Bearer ${attendeeAccessToken}`)
        .send(createSessionDto)
        .expect(403);
    });

    it('should require authentication', async () => {
      await request(app.getHttpServer())
        .post(`/events/${testEventId}/sessions`)
        .send(createSessionDto)
        .expect(401);
    });

    it('should validate date range (endAt must be after startAt)', async () => {
      const invalidSessionDto = {
        ...createSessionDto,
        startAt: '2025-06-15T17:00:00Z',
        endAt: '2025-06-15T16:00:00Z', // End before start
      };

      await request(app.getHttpServer())
        .post(`/events/${testEventId}/sessions`)
        .set('Authorization', `Bearer ${adminAccessToken}`)
        .send(invalidSessionDto)
        .expect(400);
    });

    it('should require title', async () => {
      const invalidSessionDto = {
        ...createSessionDto,
        title: '', // Empty title
      };

      await request(app.getHttpServer())
        .post(`/events/${testEventId}/sessions`)
        .set('Authorization', `Bearer ${adminAccessToken}`)
        .send(invalidSessionDto)
        .expect(400);
    });
  });

  describe('PATCH /events/:eventId/sessions/:id', () => {
    let sessionId: string;

    beforeEach(async () => {
      const session = await prisma.session.create({
        data: {
          eventId: testEventId,
          title: 'Session to Update',
          startAt: new Date('2025-06-15T20:00:00Z'),
          endAt: new Date('2025-06-15T21:00:00Z'),
        },
      });
      sessionId = session.id;
    });

    it('should allow ADMIN to update session', async () => {
      const updateDto = {
        title: 'Updated Session Title',
        description: 'Updated description',
      };

      const response = await request(app.getHttpServer())
        .patch(`/events/${testEventId}/sessions/${sessionId}`)
        .set('Authorization', `Bearer ${adminAccessToken}`)
        .send(updateDto)
        .expect(200);

      expect(response.body).toMatchObject({
        id: sessionId,
        title: 'Updated Session Title',
        description: 'Updated description',
      });
    });

    it('should allow HR to update session', async () => {
      const updateDto = {
        location: 'Updated Location',
      };

      const response = await request(app.getHttpServer())
        .patch(`/events/${testEventId}/sessions/${sessionId}`)
        .set('Authorization', `Bearer ${hrAccessToken}`)
        .send(updateDto)
        .expect(200);

      expect(response.body).toMatchObject({
        id: sessionId,
        location: 'Updated Location',
      });
    });

    it('should deny ATTENDEE from updating session', async () => {
      const updateDto = {
        title: 'Unauthorized Update',
      };

      await request(app.getHttpServer())
        .patch(`/events/${testEventId}/sessions/${sessionId}`)
        .set('Authorization', `Bearer ${attendeeAccessToken}`)
        .send(updateDto)
        .expect(403);
    });

    it('should validate date range when both dates provided', async () => {
      const updateDto = {
        startAt: '2025-06-15T22:00:00Z',
        endAt: '2025-06-15T21:00:00Z', // End before start
      };

      await request(app.getHttpServer())
        .patch(`/events/${testEventId}/sessions/${sessionId}`)
        .set('Authorization', `Bearer ${adminAccessToken}`)
        .send(updateDto)
        .expect(400);
    });

    it('should return 404 when session not found', async () => {
      const nonExistentId = 'non-existent-session-id';
      const updateDto = { title: 'Updated Title' };

      await request(app.getHttpServer())
        .patch(`/events/${testEventId}/sessions/${nonExistentId}`)
        .set('Authorization', `Bearer ${adminAccessToken}`)
        .send(updateDto)
        .expect(404);
    });
  });

  describe('DELETE /events/:eventId/sessions/:id', () => {
    let sessionId: string;

    beforeEach(async () => {
      const session = await prisma.session.create({
        data: {
          eventId: testEventId,
          title: 'Session to Delete',
          startAt: new Date('2025-06-15T22:00:00Z'),
          endAt: new Date('2025-06-15T23:00:00Z'),
        },
      });
      sessionId = session.id;
    });

    it('should allow ADMIN to delete session', async () => {
      const response = await request(app.getHttpServer())
        .delete(`/events/${testEventId}/sessions/${sessionId}`)
        .set('Authorization', `Bearer ${adminAccessToken}`)
        .expect(200);

      expect(response.body).toEqual({ message: 'Session deleted successfully' });

      // Verify session is deleted
      await request(app.getHttpServer())
        .get(`/events/${testEventId}/sessions/${sessionId}`)
        .expect(404);
    });

    it('should allow HR to delete session', async () => {
      // Create another session for HR to delete
      const hrSession = await prisma.session.create({
        data: {
          eventId: testEventId,
          title: 'HR Session to Delete',
          startAt: new Date('2025-06-16T10:00:00Z'),
          endAt: new Date('2025-06-16T11:00:00Z'),
        },
      });

      const response = await request(app.getHttpServer())
        .delete(`/events/${testEventId}/sessions/${hrSession.id}`)
        .set('Authorization', `Bearer ${hrAccessToken}`)
        .expect(200);

      expect(response.body).toEqual({ message: 'Session deleted successfully' });
    });

    it('should deny ATTENDEE from deleting session', async () => {
      await request(app.getHttpServer())
        .delete(`/events/${testEventId}/sessions/${sessionId}`)
        .set('Authorization', `Bearer ${attendeeAccessToken}`)
        .expect(403);
    });

    it('should return 404 when session not found', async () => {
      const nonExistentId = 'non-existent-session-id';

      await request(app.getHttpServer())
        .delete(`/events/${testEventId}/sessions/${nonExistentId}`)
        .set('Authorization', `Bearer ${adminAccessToken}`)
        .expect(404);
    });
  });

  describe('CRUD Flow Integration', () => {
    it('should complete full CRUD cycle', async () => {
      // 1. Create session
      const createDto = {
        title: 'Integration Test Session',
        description: 'Full CRUD test',
        location: 'Test Room',
        startAt: '2025-06-16T14:00:00Z',
        endAt: '2025-06-16T15:00:00Z',
      };

      const createResponse = await request(app.getHttpServer())
        .post(`/events/${testEventId}/sessions`)
        .set('Authorization', `Bearer ${adminAccessToken}`)
        .send(createDto)
        .expect(201);

      const sessionId = createResponse.body.id;

      // 2. Verify session appears in list
      const listResponse = await request(app.getHttpServer())
        .get(`/events/${testEventId}/sessions`)
        .expect(200);

      const createdSession = listResponse.body.find(s => s.id === sessionId);
      expect(createdSession).toBeDefined();
      expect(createdSession.title).toBe('Integration Test Session');

      // 3. Update session
      const updateDto = {
        title: 'Updated Integration Test Session',
        description: 'Updated description',
      };

      const updateResponse = await request(app.getHttpServer())
        .patch(`/events/${testEventId}/sessions/${sessionId}`)
        .set('Authorization', `Bearer ${adminAccessToken}`)
        .send(updateDto)
        .expect(200);

      expect(updateResponse.body.title).toBe('Updated Integration Test Session');

      // 4. Verify update in list
      const updatedListResponse = await request(app.getHttpServer())
        .get(`/events/${testEventId}/sessions`)
        .expect(200);

      const updatedSession = updatedListResponse.body.find(s => s.id === sessionId);
      expect(updatedSession.title).toBe('Updated Integration Test Session');

      // 5. Delete session
      await request(app.getHttpServer())
        .delete(`/events/${testEventId}/sessions/${sessionId}`)
        .set('Authorization', `Bearer ${adminAccessToken}`)
        .expect(200);

      // 6. Verify deletion
      await request(app.getHttpServer())
        .get(`/events/${testEventId}/sessions/${sessionId}`)
        .expect(404);

      // 7. Verify session no longer in list
      const finalListResponse = await request(app.getHttpServer())
        .get(`/events/${testEventId}/sessions`)
        .expect(200);

      const deletedSession = finalListResponse.body.find(s => s.id === sessionId);
      expect(deletedSession).toBeUndefined();
    });
  });
});
