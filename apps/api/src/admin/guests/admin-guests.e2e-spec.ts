import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../../app.module';
import { PrismaService } from '../../prisma.service';

describe('Admin Guests E2E Tests', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let adminAccessToken: string;

  beforeAll(async () => {
    // Set test environment variables
    process.env.NODE_ENV = 'test';
    process.env.DATABASE_URL = 'file:./test-guests-e2e.db';
    process.env.JWT_ACCESS_SECRET = 'test-guests-secret';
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

    // Create a default event for guest management
    await prisma.event.create({
      data: {
        id: 'test-event-001',
        name: 'Test Event for Guests',
        description: 'Event for testing guest management',
        startDate: new Date('2025-06-15T09:00:00Z'),
        endDate: new Date('2025-06-17T18:00:00Z'),
        timezone: 'UTC',
      },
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

  describe('Bulk Guests → CSV Export Flow', () => {
    it('should bulk add guests and export them as CSV', async () => {
      // Step 1: Bulk add guests
      const guestData = {
        guests: [
          {
            email: 'john.doe@example.com',
            firstName: 'John',
            phone: '+1234567890',
            countryCode: 'US',
          },
          {
            email: 'jane.smith@example.com',
            firstName: 'Jane',
            phone: '+1987654321',
            countryCode: 'CA',
          },
          {
            email: 'bob.wilson@example.com',
            firstName: 'Bob',
            phone: '+1555666777',
            countryCode: 'UK',
          },
          {
            email: 'alice.brown@example.com',
            firstName: 'Alice',
            countryCode: 'FR',
            // No phone number
          },
          {
            email: 'charlie.davis@example.com',
            // Minimal data - only email
          },
        ],
      };

      const bulkAddResponse = await request(app.getHttpServer())
        .post('/admin/guests')
        .set('Authorization', `Bearer ${adminAccessToken}`)
        .send(guestData)
        .expect(201);

      expect(bulkAddResponse.body.message).toContain('Processed 5 guests');
      expect(bulkAddResponse.body.summary.total).toBe(5);
      expect(bulkAddResponse.body.summary.created).toBe(5);
      expect(bulkAddResponse.body.summary.failed).toBe(0);

      expect(Array.isArray(bulkAddResponse.body.results)).toBe(true);
      expect(bulkAddResponse.body.results.length).toBe(5);

      // Verify all guests were created
      bulkAddResponse.body.results.forEach((result: any) => {
        expect(result.action).toBe('created');
        expect(result.id).toBeDefined();
        expect(result.email).toBeDefined();
      });

      // Step 2: List guests to verify they were added
      const listGuestsResponse = await request(app.getHttpServer())
        .get('/admin/guests')
        .set('Authorization', `Bearer ${adminAccessToken}`)
        .expect(200);

      expect(Array.isArray(listGuestsResponse.body)).toBe(true);
      expect(listGuestsResponse.body.length).toBe(5);

      const emails = listGuestsResponse.body.map((guest: any) => guest.email);
      expect(emails).toContain('john.doe@example.com');
      expect(emails).toContain('jane.smith@example.com');
      expect(emails).toContain('bob.wilson@example.com');
      expect(emails).toContain('alice.brown@example.com');
      expect(emails).toContain('charlie.davis@example.com');

      // Verify guest data integrity
      const johnGuest = listGuestsResponse.body.find((g: any) => g.email === 'john.doe@example.com');
      expect(johnGuest.firstName).toBe('John');
      expect(johnGuest.phone).toBe('+1234567890');
      expect(johnGuest.status).toBe('INVITED');

      // Step 3: Export CSV
      const csvResponse = await request(app.getHttpServer())
        .get('/admin/guests/export.csv')
        .set('Authorization', `Bearer ${adminAccessToken}`)
        .expect(200);

      expect(csvResponse.headers['content-type']).toBe('text/csv');
      expect(csvResponse.headers['content-disposition']).toBe('attachment; filename="guests.csv"');

      const csvContent = csvResponse.text;
      expect(typeof csvContent).toBe('string');

      // Verify CSV structure
      const csvLines = csvContent.split('\n');
      expect(csvLines.length).toBeGreaterThan(5); // Header + 5 guests

      // Check CSV headers
      const headers = csvLines[0];
      expect(headers).toBe('SrNo,FirstName,CountryCode,Phone,Email,InvitationStatus');

      // Check CSV data rows
      const dataRows = csvLines.slice(1).filter(line => line.trim() !== '');
      expect(dataRows.length).toBe(5);

      // Verify specific guest data in CSV
      const johnRow = dataRows.find(row => row.includes('john.doe@example.com'));
      expect(johnRow).toBeDefined();
      expect(johnRow).toContain('"John"');
      expect(johnRow).toContain('"US"');
      expect(johnRow).toContain('"+1234567890"');
      expect(johnRow).toContain('"INVITED"');

      // Verify guest with minimal data
      const charlieRow = dataRows.find(row => row.includes('charlie.davis@example.com'));
      expect(charlieRow).toBeDefined();
      expect(charlieRow).toContain('""'); // Empty fields should be quoted empty strings

      // Step 4: Test bulk upsert (update existing guests)
      const updateData = {
        guests: [
          {
            email: 'john.doe@example.com', // Existing guest
            firstName: 'John Updated',
            phone: '+1111111111',
            countryCode: 'US',
          },
          {
            email: 'new.guest@example.com', // New guest
            firstName: 'New Guest',
            phone: '+2222222222',
            countryCode: 'DE',
          },
        ],
      };

      const upsertResponse = await request(app.getHttpServer())
        .post('/admin/guests')
        .set('Authorization', `Bearer ${adminAccessToken}`)
        .send(updateData)
        .expect(201);

      expect(upsertResponse.body.summary.total).toBe(2);
      expect(upsertResponse.body.summary.updated).toBe(1); // John updated
      expect(upsertResponse.body.summary.created).toBe(1); // New guest created

      // Step 5: Verify updated data in new CSV export
      const updatedCsvResponse = await request(app.getHttpServer())
        .get('/admin/guests/export.csv')
        .set('Authorization', `Bearer ${adminAccessToken}`)
        .expect(200);

      const updatedCsvContent = updatedCsvResponse.text;
      const updatedDataRows = updatedCsvContent.split('\n').slice(1).filter(line => line.trim() !== '');
      expect(updatedDataRows.length).toBe(6); // 5 original + 1 new

      const updatedJohnRow = updatedDataRows.find(row => row.includes('john.doe@example.com'));
      expect(updatedJohnRow).toContain('"John Updated"');
      expect(updatedJohnRow).toContain('"+1111111111"');

      const newGuestRow = updatedDataRows.find(row => row.includes('new.guest@example.com'));
      expect(newGuestRow).toBeDefined();
      expect(newGuestRow).toContain('"New Guest"');
    });

    it('should handle invalid guest data gracefully', async () => {
      const invalidData = {
        guests: [
          {
            email: 'valid@example.com',
            firstName: 'Valid Guest',
          },
          {
            email: 'invalid-email', // Invalid email format
            firstName: 'Invalid Guest',
          },
          {
            // Missing email entirely
            firstName: 'No Email Guest',
          },
        ],
      };

      const response = await request(app.getHttpServer())
        .post('/admin/guests')
        .set('Authorization', `Bearer ${adminAccessToken}`)
        .send(invalidData)
        .expect(400); // Should return validation error

      // The exact response depends on validation implementation
      // but it should not crash the server
    });
  });
});
