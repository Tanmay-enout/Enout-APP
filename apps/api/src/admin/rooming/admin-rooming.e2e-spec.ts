import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../../app.module';
import { PrismaService } from '../../prisma.service';

describe('Admin Rooming E2E Tests', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let adminAccessToken: string;

  beforeAll(async () => {
    // Set test environment variables
    process.env.NODE_ENV = 'test';
    process.env.DATABASE_URL = 'file:./test-rooming-e2e.db';
    process.env.JWT_ACCESS_SECRET = 'test-rooming-secret';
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

    // Setup test database and get admin token
    await setupTestDatabase();
    adminAccessToken = await getAdminToken();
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
    await prisma.eventAttendee.deleteMany();
    await prisma.event.deleteMany();
    await prisma.refreshToken.deleteMany();
    await prisma.oTP.deleteMany();
    await prisma.user.deleteMany();

    // Create admin user
    await prisma.user.create({
      data: {
        email: 'admin@enout.local',
        name: 'Admin User',
        role: 'ADMIN',
      },
    });

    // Create test event
    const event = await prisma.event.create({
      data: {
        id: 'test-event-rooming',
        name: 'Test Event for Rooming',
        description: 'Event for testing room assignments',
        startDate: new Date('2025-06-15T09:00:00Z'),
        endDate: new Date('2025-06-17T18:00:00Z'),
        timezone: 'UTC',
      },
    });

    // Create test attendees
    await prisma.eventAttendee.createMany({
      data: [
        {
          id: 'attendee-001',
          eventId: event.id,
          inviteEmail: 'guest1@example.com',
          firstName: 'Guest One',
          status: 'INVITED',
        },
        {
          id: 'attendee-002',
          eventId: event.id,
          inviteEmail: 'guest2@example.com',
          firstName: 'Guest Two',
          status: 'INVITED',
        },
        {
          id: 'attendee-003',
          eventId: event.id,
          inviteEmail: 'guest3@example.com',
          firstName: 'Guest Three',
          status: 'INVITED',
        },
        {
          id: 'attendee-004',
          eventId: event.id,
          inviteEmail: 'guest4@example.com',
          firstName: 'Guest Four',
          status: 'INVITED',
        },
      ],
    });
  }

  async function teardownTestDatabase() {
    await prisma.roomAssignment.deleteMany();
    await prisma.room.deleteMany();
    await prisma.eventAttendee.deleteMany();
    await prisma.event.deleteMany();
    await prisma.refreshToken.deleteMany();
    await prisma.oTP.deleteMany();
    await prisma.user.deleteMany();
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

  describe('Room Capacity Management Flow', () => {
    it('should create room, assign guests until capacity, then fail on next assignment', async () => {
      // Step 1: Create rooms with different capacities
      const eventId = 'test-event-rooming';
      
      const createRoom1Response = await request(app.getHttpServer())
        .post(`/admin/rooming/events/${eventId}/rooms`)
        .set('Authorization', `Bearer ${adminAccessToken}`)
        .send({
          name: 'Small Room',
          capacity: 2,
          building: 'Main Building',
          floor: '1st Floor',
        })
        .expect(201);

      const createRoom2Response = await request(app.getHttpServer())
        .post(`/admin/rooming/events/${eventId}/rooms`)
        .set('Authorization', `Bearer ${adminAccessToken}`)
        .send({
          name: 'Single Room',
          capacity: 1,
          building: 'Main Building',
          floor: '2nd Floor',
        })
        .expect(201);

      const createRoom3Response = await request(app.getHttpServer())
        .post(`/admin/rooming/events/${eventId}/rooms`)
        .set('Authorization', `Bearer ${adminAccessToken}`)
        .send({
          name: 'Suite Room',
          capacity: 4,
          building: 'Main Building',
          floor: '3rd Floor',
        })
        .expect(201);

      const smallRoomId = createRoom1Response.body.room.id;
      const singleRoomId = createRoom2Response.body.room.id;
      const suiteRoomId = createRoom3Response.body.room.id;

      // Step 2: List rooms to verify creation and get full details
      const listRoomsResponse = await request(app.getHttpServer())
        .get(`/admin/rooming/events/${eventId}/rooms`)
        .set('Authorization', `Bearer ${adminAccessToken}`)
        .expect(200);

      expect(Array.isArray(listRoomsResponse.body.rooms)).toBe(true);
      expect(listRoomsResponse.body.rooms.length).toBe(3);

      const smallRoom = listRoomsResponse.body.rooms.find((r: any) => r.id === smallRoomId);
      expect(smallRoom.capacity).toBe(2);
      expect(smallRoom.assignedCount).toBe(0);
      expect(smallRoom.availableCapacity).toBe(2);

      // Step 3: Test Single Room (capacity 1) - should succeed once, fail twice
      
      // First assignment to single room - should succeed
      const singleRoomAssign1 = await request(app.getHttpServer())
        .post('/admin/rooming/assignments')
        .set('Authorization', `Bearer ${adminAccessToken}`)
        .send({
          roomId: singleRoomId,
          attendeeId: 'attendee-001',
        })
        .expect(201);

      expect(singleRoomAssign1.body.message).toContain('assigned to room successfully');
      expect(singleRoomAssign1.body.assignment.roomName).toBe('Single Room');

      // Second assignment to single room - should fail (capacity exceeded)
      await request(app.getHttpServer())
        .post('/admin/rooming/assignments')
        .set('Authorization', `Bearer ${adminAccessToken}`)
        .send({
          roomId: singleRoomId,
          attendeeId: 'attendee-002',
        })
        .expect(400);

      // Step 4: Test Small Room (capacity 2) - should succeed twice, fail on third
      
      // First assignment to small room - should succeed
      const smallRoomAssign1 = await request(app.getHttpServer())
        .post('/admin/rooming/assignments')
        .set('Authorization', `Bearer ${adminAccessToken}`)
        .send({
          roomId: smallRoomId,
          attendeeId: 'attendee-002',
        })
        .expect(201);

      expect(smallRoomAssign1.body.assignment.roomName).toBe('Small Room');

      // Second assignment to small room - should succeed
      const smallRoomAssign2 = await request(app.getHttpServer())
        .post('/admin/rooming/assignments')
        .set('Authorization', `Bearer ${adminAccessToken}`)
        .send({
          roomId: smallRoomId,
          attendeeId: 'attendee-003',
        })
        .expect(201);

      expect(smallRoomAssign2.body.assignment.roomName).toBe('Small Room');

      // Third assignment to small room - should fail (capacity exceeded)
      const smallRoomAssign3Response = await request(app.getHttpServer())
        .post('/admin/rooming/assignments')
        .set('Authorization', `Bearer ${adminAccessToken}`)
        .send({
          roomId: smallRoomId,
          attendeeId: 'attendee-004',
        })
        .expect(400);

      expect(smallRoomAssign3Response.body.message).toContain('at full capacity');
      expect(smallRoomAssign3Response.body.message).toContain('2 guests');

      // Step 5: Verify room occupancy status
      const finalRoomsResponse = await request(app.getHttpServer())
        .get(`/admin/rooming/events/${eventId}/rooms`)
        .set('Authorization', `Bearer ${adminAccessToken}`)
        .expect(200);

      const finalSmallRoom = finalRoomsResponse.body.rooms.find((r: any) => r.id === smallRoomId);
      const finalSingleRoom = finalRoomsResponse.body.rooms.find((r: any) => r.id === singleRoomId);

      // Small room should be at capacity
      expect(finalSmallRoom.capacity).toBe(2);
      expect(finalSmallRoom.assignedCount).toBe(2);
      expect(finalSmallRoom.availableCapacity).toBe(0);
      expect(finalSmallRoom.assignedGuests).toHaveLength(2);

      // Single room should be at capacity
      expect(finalSingleRoom.capacity).toBe(1);
      expect(finalSingleRoom.assignedCount).toBe(1);
      expect(finalSingleRoom.availableCapacity).toBe(0);
      expect(finalSingleRoom.assignedGuests).toHaveLength(1);

      // Verify assigned guest details
      expect(finalSmallRoom.assignedGuests[0].email).toBeDefined();
      expect(finalSmallRoom.assignedGuests[0].assignedAt).toBeDefined();

      // Step 6: Test error cases

      // Try to assign same attendee to another room (should fail)
      await request(app.getHttpServer())
        .post('/admin/rooming/assignments')
        .set('Authorization', `Bearer ${adminAccessToken}`)
        .send({
          roomId: smallRoomId,
          attendeeId: 'attendee-002', // Already assigned
        })
        .expect(400);

      // Try to assign non-existent attendee (should fail)
      await request(app.getHttpServer())
        .post('/admin/rooming/assignments')
        .set('Authorization', `Bearer ${adminAccessToken}`)
        .send({
          roomId: smallRoomId,
          attendeeId: 'nonexistent-attendee',
        })
        .expect(404);

      // Try to assign to non-existent room (should fail)
      await request(app.getHttpServer())
        .post('/admin/rooming/assignments')
        .set('Authorization', `Bearer ${adminAccessToken}`)
        .send({
          roomId: 'nonexistent-room',
          attendeeId: 'attendee-004',
        })
        .expect(404);

      // Step 7: Test unassignment
      const unassignResponse = await request(app.getHttpServer())
        .delete('/admin/rooming/assignments/attendee-002')
        .set('Authorization', `Bearer ${adminAccessToken}`)
        .expect(200);

      expect(unassignResponse.body.message).toContain('unassigned from room successfully');
      expect(unassignResponse.body.unassignment.roomName).toBe('Small Room');

      // Verify room has available capacity again
      const afterUnassignResponse = await request(app.getHttpServer())
        .get(`/admin/rooming/events/${eventId}/rooms`)
        .set('Authorization', `Bearer ${adminAccessToken}`)
        .expect(200);

      const afterUnassignSmallRoom = afterUnassignResponse.body.rooms.find((r: any) => r.id === smallRoomId);
      expect(afterUnassignSmallRoom.assignedCount).toBe(1);
      expect(afterUnassignSmallRoom.availableCapacity).toBe(1);

      // Should now be able to assign attendee-004 to small room
      await request(app.getHttpServer())
        .post('/admin/rooming/assignments')
        .set('Authorization', `Bearer ${adminAccessToken}`)
        .send({
          roomId: smallRoomId,
          attendeeId: 'attendee-004',
        })
        .expect(201);
    });

    it('should handle zero capacity rooms correctly', async () => {
      // Create a room with zero capacity
      const zeroCapacityRoomData = {
        rooms: [
          {
            name: 'Storage Room',
            category: 'Storage',
            maxGuests: 0,
          },
        ],
      };

      const eventId = 'test-event-rooming';
      
      const createResponse = await request(app.getHttpServer())
        .post(`/admin/rooming/events/${eventId}/rooms`)
        .set('Authorization', `Bearer ${adminAccessToken}`)
        .send({
          name: 'Storage Room',
          capacity: 0,
          building: 'Storage Building',
          notes: 'Storage room with zero capacity',
        })
        .expect(201);

      const storageRoomId = createResponse.body.room.id;

      // Try to assign to zero capacity room - should fail immediately
      await request(app.getHttpServer())
        .post('/admin/rooming/assignments')
        .set('Authorization', `Bearer ${adminAccessToken}`)
        .send({
          roomId: storageRoomId,
          attendeeId: 'attendee-004',
        })
        .expect(400);
    });
  });
});
