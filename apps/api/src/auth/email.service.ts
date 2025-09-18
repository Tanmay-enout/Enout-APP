import { Injectable, Logger } from '@nestjs/common';
import * as nodemailer from 'nodemailer';

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);
  private transporter: nodemailer.Transporter;

  constructor() {
    this.transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'localhost',
      port: parseInt(process.env.SMTP_PORT || '1025'),
      secure: false,
      auth:
        process.env.SMTP_USER && process.env.SMTP_PASS
          ? {
              user: process.env.SMTP_USER,
              pass: process.env.SMTP_PASS,
            }
          : undefined,
    });
  }

  async sendOtpEmail(email: string, code: string): Promise<void> {
    try {
      const info = await this.transporter.sendMail({
        from: process.env.MAIL_FROM || 'Enout <no-reply@enout.local>',
        to: email,
        subject: 'Your Enout verification code',
        text: `Your verification code is ${code}. This code is valid for 10 minutes.`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #333;">Your Enout Verification Code</h2>
            <p>Your verification code is:</p>
            <div style="background: #f5f5f5; padding: 20px; text-align: center; font-size: 24px; font-weight: bold; letter-spacing: 5px; margin: 20px 0;">
              ${code}
            </div>
            <p>This code is valid for 10 minutes.</p>
            <p style="color: #666; font-size: 14px;">If you didn't request this code, please ignore this email.</p>
          </div>
        `,
      });

      this.logger.log(`OTP email sent to ${email}, messageId: ${info.messageId}`);
    } catch (error) {
      this.logger.error(`Failed to send OTP email to ${email}:`, error);
      throw error;
    }
  }

  async sendInvitationEmail(
    email: string,
    firstName?: string,
    eventName?: string,
  ): Promise<boolean> {
    try {
      const displayName = firstName ? ` ${firstName}` : '';
      const eventInfo = eventName ? ` for ${eventName}` : '';
      
      const info = await this.transporter.sendMail({
        from: process.env.MAIL_FROM || 'Enout <no-reply@enout.local>',
        to: email,
        subject: `You're invited${eventInfo}!`,
        text: `Hello${displayName},\n\nYou have been invited to an event${eventInfo}. Please check your dashboard for more details.\n\nBest regards,\nThe Enout Team`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #333;">You're Invited${eventInfo}!</h2>
            <p>Hello${displayName},</p>
            <p>You have been invited to an event${eventInfo}. Please check your dashboard for more details.</p>
            <div style="background: #f8f9fa; padding: 20px; border-radius: 8px; margin: 20px 0;">
              <p style="margin: 0; color: #666;">This is an automated invitation. Please do not reply to this email.</p>
            </div>
            <p>Best regards,<br>The Enout Team</p>
          </div>
        `,
      });

      this.logger.log(`Invitation email sent to ${email}, messageId: ${info.messageId}`);
      return true;
    } catch (error) {
      this.logger.error(`Failed to send invitation email to ${email}:`, error);
      return false;
    }
  }

  isSmtpConfigured(): boolean {
    return !!(
      process.env.SMTP_HOST &&
      process.env.SMTP_PORT &&
      process.env.SMTP_USER &&
      process.env.SMTP_PASS
    );
  }
}
