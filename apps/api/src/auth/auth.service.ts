import {
  Injectable,
  BadRequestException,
  UnauthorizedException,
  Logger,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma.service';
import { EmailService } from './email.service';
import { JwtPayload } from './jwt.strategy';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
    private emailService: EmailService,
  ) {}

  private normalizeEmail(email: string): string {
    return email.toLowerCase().trim();
  }

  private generateOtpCode(): string {
    return Math.floor(100000 + Math.random() * 900000).toString();
  }

  async checkEmailInvitation(email: string): Promise<{ invited: boolean }> {
    const normalizedEmail = this.normalizeEmail(email);
    
    const attendee = await this.prisma.eventAttendee.findFirst({
      where: { inviteEmail: normalizedEmail },
    });

    return { invited: !!attendee };
  }

  async requestOtp(email: string): Promise<{ ok: boolean; debugCode?: string }> {
    const normalizedEmail = this.normalizeEmail(email);

    // Check if email is invited
    const attendee = await this.prisma.eventAttendee.findFirst({
      where: { inviteEmail: normalizedEmail },
    });

    // Always return ok: true for security (don't reveal if email is invited)
    if (!attendee) {
      this.logger.log(`OTP requested for non-invited email: ${normalizedEmail}`);
      return { ok: true };
    }

    // Check cooldown (60 seconds)
    const recentOtp = await this.prisma.oTP.findFirst({
      where: {
        email: normalizedEmail,
        createdAt: {
          gte: new Date(Date.now() - 60 * 1000), // 60 seconds ago
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    if (recentOtp) {
      this.logger.warn(`OTP cooldown active for email: ${normalizedEmail}`);
      return { ok: true }; // Don't reveal cooldown to prevent timing attacks
    }

    // Check daily limit (5 OTPs per day)
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    
    const todayOtpCount = await this.prisma.oTP.count({
      where: {
        email: normalizedEmail,
        createdAt: {
          gte: todayStart,
        },
      },
    });

    if (todayOtpCount >= 5) {
      this.logger.warn(`Daily OTP limit exceeded for email: ${normalizedEmail}`);
      return { ok: true }; // Don't reveal limit to prevent abuse
    }

    // Generate and save OTP
    const code = this.generateOtpCode();
    const hash = await bcrypt.hash(code, 10);
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    await this.prisma.oTP.create({
      data: {
        email: normalizedEmail,
        hash,
        expiresAt,
        attempts: 0,
      },
    });

    // Send email
    try {
      await this.emailService.sendOtpEmail(normalizedEmail, code);
      this.logger.log(`OTP sent to invited email: ${normalizedEmail}`);
    } catch (error) {
      this.logger.error(`Failed to send OTP email to ${normalizedEmail}:`, error);
      // Don't throw error to prevent revealing email sending issues
    }

    // Log OTP in non-production environments
    if (process.env.NODE_ENV !== 'production') {
      this.logger.log(`🔐 OTP for ${normalizedEmail}: ${code}`);
    }

    // Include debug code if enabled for development
    const shouldExposeOtp = process.env.DEV_EXPOSE_OTP === 'true' && process.env.NODE_ENV !== 'production';
    
    return { 
      ok: true,
      ...(shouldExposeOtp && { debugCode: code })
    };
  }

  async verifyOtp(email: string, code: string): Promise<{
    accessToken: string;
    refreshToken: string;
    user: { id: string; email: string; role: string };
  }> {
    const normalizedEmail = this.normalizeEmail(email);

    // Find the most recent unused OTP
    const otpRecord = await this.prisma.oTP.findFirst({
      where: {
        email: normalizedEmail,
        usedAt: null,
      },
      orderBy: { createdAt: 'desc' },
    });

    if (!otpRecord) {
      throw new UnauthorizedException('Invalid or expired verification code');
    }

    // Check if OTP is expired
    if (otpRecord.expiresAt < new Date()) {
      throw new UnauthorizedException('Verification code has expired');
    }

    // Check if OTP is locked due to too many attempts
    if (otpRecord.attempts >= 5) {
      throw new UnauthorizedException('Too many failed attempts. Please request a new code');
    }

    // Verify the code
    const isValid = await bcrypt.compare(code, otpRecord.hash);
    
    if (!isValid) {
      // Increment attempts
      await this.prisma.oTP.update({
        where: { id: otpRecord.id },
        data: { attempts: otpRecord.attempts + 1 },
      });
      
      throw new UnauthorizedException('Invalid verification code');
    }

    // Mark OTP as used
    await this.prisma.oTP.update({
      where: { id: otpRecord.id },
      data: { usedAt: new Date() },
    });

    // Check if user already exists to preserve existing role
    const existingUser = await this.prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    let userRole = 'ATTENDEE';
    
    if (existingUser) {
      // Preserve existing role for existing users
      userRole = existingUser.role;
    } else {
      // Determine role for new users based on email allowlists
      const adminEmails = (process.env.ADMIN_EMAILS || '').split(',').map(e => e.trim().toLowerCase()).filter(e => e);
      const hrEmails = (process.env.HR_EMAILS || '').split(',').map(e => e.trim().toLowerCase()).filter(e => e);
      
      if (adminEmails.includes(normalizedEmail)) {
        userRole = 'ADMIN';
      } else if (hrEmails.includes(normalizedEmail)) {
        userRole = 'HR';
      }
    }

    // Upsert user
    const user = await this.prisma.user.upsert({
      where: { email: normalizedEmail },
      update: { 
        updatedAt: new Date(),
      },
      create: {
        email: normalizedEmail,
        role: userRole,
      },
    });

    // Generate tokens
    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
    };

    const accessToken = this.jwtService.sign(payload, {
      secret: process.env.JWT_SECRET || 'dev-secret',
      expiresIn: process.env.JWT_EXPIRES_IN || '15m',
    });

    const refreshToken = this.jwtService.sign(payload, {
      secret: process.env.REFRESH_SECRET || 'dev-refresh',
      expiresIn: process.env.REFRESH_EXPIRES_IN || '7d',
    });

    // Save refresh token
    const refreshTokenHash = await bcrypt.hash(refreshToken, 10);
    const refreshExpiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

    await this.prisma.refreshToken.create({
      data: {
        userId: user.id,
        tokenHash: refreshTokenHash,
        expiresAt: refreshExpiresAt,
      },
    });

    this.logger.log(`User authenticated successfully: ${user.email}`);

    return {
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
      },
    };
  }

  async getCurrentUser(userId: string) {
    return this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        name: true,
        createdAt: true,
      },
    });
  }
}
