import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { JwtService } from '@nestjs/jwt';
import { AdminModule } from './admin.module';
import { Role } from '../auth/roles.decorator';

describe('AdminProbeController (e2e)', () => {
  let app: INestApplication;
  let jwtService: JwtService;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AdminModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    jwtService = moduleFixture.get<JwtService>(JwtService);
    
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  const createToken = (role: Role) => {
    return jwtService.sign(
      { 
        sub: 'test-user-id', 
        email: `${role.toLowerCase()}@test.com`, 
        role 
      },
      { secret: process.env.JWT_SECRET || 'dev-secret' }
    );
  };

  describe('GET /admin/ping', () => {
    it('should return 200 for ADMIN user', async () => {
      const token = createToken(Role.ADMIN);

      const response = await request(app.getHttpServer())
        .get('/admin/ping')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      expect(response.body).toEqual({ ok: true });
    });

    it('should return 200 for HR user', async () => {
      const token = createToken(Role.HR);

      const response = await request(app.getHttpServer())
        .get('/admin/ping')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      expect(response.body).toEqual({ ok: true });
    });

    it('should return 403 for ATTENDEE user', async () => {
      const token = createToken(Role.ATTENDEE);

      await request(app.getHttpServer())
        .get('/admin/ping')
        .set('Authorization', `Bearer ${token}`)
        .expect(403);
    });

    it('should return 401 without token', async () => {
      await request(app.getHttpServer())
        .get('/admin/ping')
        .expect(401);
    });

    it('should return 401 with invalid token', async () => {
      await request(app.getHttpServer())
        .get('/admin/ping')
        .set('Authorization', 'Bearer invalid-token')
        .expect(401);
    });
  });
});
