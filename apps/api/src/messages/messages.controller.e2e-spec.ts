import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../app.module';
import { PrismaService } from '../prisma.service';
import { JwtService } from '@nestjs/jwt';

describe('MessagesController (e2e) - Jest', () => {
  let app: INestApplication;
  let prismaService: PrismaService;
  let jwtService: JwtService;
  let accessToken: string;

  beforeAll(async () => {
    // Set environment variables to match test setup
    process.env.NODE_ENV = 'test';
    process.env.JWT_ACCESS_SECRET = process.env.JWT_ACCESS_SECRET || 'test_access_secret_change_me';
    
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
    jwtService = moduleFixture.get<JwtService>(JwtService);
    
    // Clean up and create a test user
    await prismaService.user.deleteMany({});
    
    const testUser = await prismaService.user.create({
      data: {
        email: 'test@example.com',
        name: 'Test User',
        role: 'ATTENDEE',
      },
    });

    accessToken = jwtService.sign({
      sub: testUser.id,
      email: testUser.email,
      role: testUser.role,
    });
    
    // JWT token generated successfully for authenticated requests
  });

  afterAll(async () => {
    await app.close();
  });

  describe('GET /messages', () => {
    it('should return 5 messages when called with valid Bearer token', () => {
      return request(app.getHttpServer())
        .get('/messages')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveLength(5);
          expect(res.body[0]).toHaveProperty('id');
          expect(res.body[0]).toHaveProperty('subject');
          expect(res.body[0]).toHaveProperty('body');
          expect(res.body[0]).toHaveProperty('createdAt');
          expect(res.body[0]).toHaveProperty('read');
          expect(res.body[0]).toHaveProperty('attachments');
        });
    });

    it('should return 401 without Bearer token', () => {
      return request(app.getHttpServer())
        .get('/messages')
        .expect(401);
    });
  });

  describe('GET /messages/:id', () => {
    it('should return specific message when called with valid Bearer token', () => {
      return request(app.getHttpServer())
        .get('/messages/msg_001')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200)
        .expect((res) => {
          expect(res.body.id).toBe('msg_001');
          expect(res.body.subject).toContain('Welcome');
        });
    });

    it('should return 404 for invalid message id', () => {
      return request(app.getHttpServer())
        .get('/messages/invalid_id')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(404);
    });

    it('should return 401 without Bearer token', () => {
      return request(app.getHttpServer())
        .get('/messages/msg_001')
        .expect(401);
    });
  });
});
