
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { Test } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import { UnauthorizedException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { AuthService } from './auth.service';
import { PrismaService } from '../prisma.service';
import { EmailService } from './email.service';

/** --- Prisma double that matches what AuthService uses --- */
type Fn = ReturnType<typeof vi.fn>;
const makePrisma = () => {
  const otpAccessor = {
    findFirst: vi.fn(), // read last OTP / cooldown checks
    create: vi.fn(),    // create OTP
    update: vi.fn(),    // set used/attempts
    count: vi.fn(),     // daily limit
  };
  return {
    oTP: otpAccessor,
    eventAttendee: {
      findFirst: vi.fn(),
    },
    user: {
      findUnique: vi.fn(),
      upsert: vi.fn(),
    },
    refreshToken: {
      create: vi.fn(),
    },
  };
};

const makeEmail = () => ({ sendOtpEmail: vi.fn() });
const makeJwt = () => ({ sign: vi.fn().mockReturnValue('jwt.token') });

describe('AuthService', () => {
  let prisma: ReturnType<typeof makePrisma>;
  let email: ReturnType<typeof makeEmail>;
  let jwt: ReturnType<typeof makeJwt>;
  let service: AuthService;

  beforeEach(async () => {
    vi.clearAllMocks();

    prisma = makePrisma();
    email = makeEmail();
    jwt = makeJwt();

    service = new AuthService(prisma as any, jwt as any, email as any);
  });

  describe('requestOtp', () => {
    it('returns {ok:true} for unknown email (no leak)', async () => {
      prisma.eventAttendee.findFirst.mockResolvedValue(null); // not invited
      prisma.oTP.count.mockResolvedValue(0);
      prisma.oTP.findFirst.mockResolvedValue(null); // no cooldown

      const res = await service.requestOtp('unknown@example.com');
      expect(res).toEqual({ ok: true });
      expect(email.sendOtpEmail).not.toHaveBeenCalled();
    });

    it('creates hashed OTP + emails it for invited email', async () => {
      prisma.eventAttendee.findFirst.mockResolvedValue({ id: 'att1', eventId: 'evt1' });
      prisma.oTP.count.mockResolvedValue(0);
      prisma.oTP.findFirst.mockResolvedValue(null); // no cooldown
      prisma.oTP.create.mockImplementation(async (args: any) => ({
        id: 'otp1',
        ...args.data,
      }));

      const res = await service.requestOtp('invited@company.com');
      expect(res).toEqual({ ok: true });

      // verify created hash exists
      const call = prisma.oTP.create.mock.calls[0][0];
      expect(call.data.email).toBe('invited@company.com');
      expect(typeof call.data.hash).toBe('string');

      // verify email sent with a 6-digit code
      expect(email.sendOtpEmail).toHaveBeenCalledTimes(1);
      const [to, code] = email.sendOtpEmail.mock.calls[0];
      expect(to).toBe('invited@company.com');
      expect(code).toMatch(/^\d{6}$/);
    });
  });

  describe('verifyOtp', () => {
    it('succeeds with correct code', async () => {
      const emailAddr = 'invited@company.com';
      const plain = '123456';
      const hash = await bcrypt.hash(plain, 10);

      prisma.oTP.findFirst.mockResolvedValue({
        id: 'otp1',
        email: emailAddr,
        hash,
        expiresAt: new Date(Date.now() + 10 * 60 * 1000),
        usedAt: null,
        attempts: 0,
      });
      prisma.oTP.update.mockResolvedValue({});
      prisma.user.findUnique.mockResolvedValue(null); // User doesn't exist yet
      prisma.user.upsert.mockResolvedValue({ id: 'u1', email: emailAddr, role: 'ATTENDEE' });
      prisma.refreshToken.create.mockResolvedValue({});

      const res = await service.verifyOtp(emailAddr, plain);
      expect(res.user.email).toBe(emailAddr);
      expect(res.accessToken).toBeTruthy();
      expect(res.refreshToken).toBeTruthy();
    });

    it('fails with wrong code and increments attempts', async () => {
      const emailAddr = 'invited@company.com';
      const hash = await bcrypt.hash('123456', 10);
      prisma.oTP.findFirst.mockResolvedValue({
        id: 'otp1',
        email: emailAddr,
        hash,
        expiresAt: new Date(Date.now() + 10 * 60 * 1000),
        usedAt: null,
        attempts: 0,
      });
      prisma.oTP.update.mockResolvedValue({});

      await expect(service.verifyOtp(emailAddr, '000000'))
        .rejects.toBeInstanceOf(UnauthorizedException);

      expect(prisma.oTP.update).toHaveBeenCalled();
    });

    it('fails with expired OTP', async () => {
      const emailAddr = 'invited@company.com';
      const hash = await bcrypt.hash('123456', 10);
      prisma.oTP.findFirst.mockResolvedValue({
        id: 'otp1',
        email: emailAddr,
        hash,
        expiresAt: new Date(Date.now() - 1000), // expired
        usedAt: null,
        attempts: 0,
      });

      await expect(service.verifyOtp(emailAddr, '123456'))
        .rejects.toBeInstanceOf(UnauthorizedException);
    });

    it('locks after 5 attempts', async () => {
      const emailAddr = 'invited@company.com';
      const hash = await bcrypt.hash('123456', 10);
      prisma.oTP.findFirst.mockResolvedValue({
        id: 'otp1',
        email: emailAddr,
        hash,
        expiresAt: new Date(Date.now() + 10 * 60 * 1000),
        usedAt: null,
        attempts: 5,
      });

      await expect(service.verifyOtp(emailAddr, '000000'))
        .rejects.toThrow(/Too many failed attempts/i);
    });
  });
});
