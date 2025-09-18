import { Injectable, NotFoundException, Logger, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma.service';
import { BulkUpsertGuestDto } from './dto/guest.dto';
import { CsvImportSummaryDto, CsvImportErrorDto, CsvGuestRowDto } from '../../guests/dto/csv-import.dto';
import { InviteResponseDto, InviteErrorDto, BulkInviteDto, InviteStatus } from '../../guests/dto/invite.dto';
import { EmailService } from '../../auth/email.service';
import * as csv from 'fast-csv';
import { Readable } from 'stream';

@Injectable()
export class AdminGuestsService {
  private readonly logger = new Logger(AdminGuestsService.name);

  constructor(
    private prisma: PrismaService,
    private emailService: EmailService,
  ) {}

  async listGuests() {
    const attendees = await this.prisma.eventAttendee.findMany({
      select: {
        id: true,
        firstName: true,
        phone: true,
        inviteEmail: true,
        status: true,
        countryCode: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return attendees.map(attendee => ({
      id: attendee.id,
      firstName: attendee.firstName,
      phone: attendee.phone,
      email: attendee.inviteEmail,
      status: attendee.status,
      countryCode: attendee.countryCode,
    }));
  }

  async bulkUpsertGuests(guests: BulkUpsertGuestDto[]) {
    const results = [];
    
    // Get the first available event (or create a default one)
    let event = await this.prisma.event.findFirst();
    
    if (!event) {
      event = await this.prisma.event.create({
        data: {
          name: 'Default Event',
          description: 'Default event for guest management',
          startDate: new Date('2025-06-15T09:00:00Z'),
          endDate: new Date('2025-06-17T18:00:00Z'),
          timezone: 'UTC',
        },
      });
    }

    for (const guest of guests) {
      try {
        const existingAttendee = await this.prisma.eventAttendee.findFirst({
          where: {
            inviteEmail: guest.email,
            eventId: event.id,
          },
        });

        let attendee;
        if (existingAttendee) {
          // Update existing attendee
          attendee = await this.prisma.eventAttendee.update({
            where: { id: existingAttendee.id },
            data: {
              firstName: guest.firstName,
              phone: guest.phone,
              countryCode: guest.countryCode,
            },
          });
          results.push({ action: 'updated', email: guest.email, id: attendee.id });
        } else {
          // Create new attendee
          attendee = await this.prisma.eventAttendee.create({
            data: {
              eventId: event.id,
              inviteEmail: guest.email,
              firstName: guest.firstName,
              phone: guest.phone,
              countryCode: guest.countryCode,
              status: 'INVITED',
            },
          });
          results.push({ action: 'created', email: guest.email, id: attendee.id });
        }
      } catch (error) {
        this.logger.error(`Failed to upsert guest ${guest.email}:`, error);
        results.push({ action: 'failed', email: guest.email, error: error.message });
      }
    }

    return {
      message: `Processed ${guests.length} guests`,
      results,
      summary: {
        total: guests.length,
        created: results.filter(r => r.action === 'created').length,
        updated: results.filter(r => r.action === 'updated').length,
        failed: results.filter(r => r.action === 'failed').length,
      },
    };
  }

  async sendInvite(id: string) {
    const attendee = await this.prisma.eventAttendee.findUnique({
      where: { id },
      include: {
        event: {
          select: {
            name: true,
          },
        },
      },
    });

    if (!attendee) {
      throw new NotFoundException(`Guest with ID "${id}" not found`);
    }

    // Update status to INVITED
    await this.prisma.eventAttendee.update({
      where: { id },
      data: { status: 'INVITED' },
    });

    // Log the invite sending (stub implementation)
    this.logger.log(`📧 Invite sent to ${attendee.inviteEmail} for event: ${attendee.event.name}`);

    return {
      message: `Invitation sent to ${attendee.inviteEmail}`,
      guestId: id,
      email: attendee.inviteEmail,
      status: 'INVITED',
    };
  }

  async exportGuestsCsv() {
    const guests = await this.listGuests();
    
    // Create CSV content
    const headers = ['SrNo', 'FirstName', 'CountryCode', 'Phone', 'Email', 'InvitationStatus'];
    const csvRows = [headers.join(',')];

    guests.forEach((guest, index) => {
      const row = [
        (index + 1).toString(),
        guest.firstName || '',
        guest.countryCode || '',
        guest.phone || '',
        guest.email,
        guest.status,
      ];
      csvRows.push(row.map(field => `"${field}"`).join(','));
    });

    return csvRows.join('\n');
  }

  async importGuestsFromCsv(
    csvBuffer: Buffer,
    dryRun: boolean = false,
  ): Promise<CsvImportSummaryDto> {
    const summary: CsvImportSummaryDto = {
      created: 0,
      updated: 0,
      skipped: 0,
      errors: [],
      dryRun,
    };

    try {
      const csvData = await this.parseCsvBuffer(csvBuffer);
      const validatedData = this.validateCsvData(csvData, summary);
      
      if (dryRun) {
        // For dry run, just count what would be created/updated
        const existingEmails = await this.getExistingEmails(validatedData.map(row => row.email));
        
        for (const row of validatedData) {
          if (existingEmails.has(row.email.toLowerCase())) {
            summary.updated++;
          } else {
            summary.created++;
          }
        }
      } else {
        // Actually perform the upsert operations
        await this.performUpsertOperations(validatedData, summary);
      }

      return summary;
    } catch (error) {
      throw new BadRequestException(`CSV parsing failed: ${error.message}`);
    }
  }

  private async parseCsvBuffer(csvBuffer: Buffer): Promise<CsvGuestRowDto[]> {
    return new Promise((resolve, reject) => {
      const results: CsvGuestRowDto[] = [];
      const stream = Readable.from(csvBuffer.toString());

      csv.parseStream(stream, { 
        headers: true,
        ignoreEmpty: true,
        trim: true,
      })
        .on('data', (row) => {
          // Normalize header names (case-insensitive)
          const normalizedRow: CsvGuestRowDto = {
            email: row.email || row.Email || row.EMAIL || '',
            firstName: row.firstName || row.FirstName || row.FIRSTNAME || row['first name'] || row['First Name'] || '',
            lastName: row.lastName || row.LastName || row.LASTNAME || row['last name'] || row['Last Name'] || '',
            phone: row.phone || row.Phone || row.PHONE || '',
            company: row.company || row.Company || row.COMPANY || '',
            status: row.status || row.Status || row.STATUS || 'INVITED',
            notes: row.notes || row.Notes || row.NOTES || '',
          };
          results.push(normalizedRow);
        })
        .on('end', () => resolve(results))
        .on('error', (error) => reject(error));
    });
  }

  private validateCsvData(data: CsvGuestRowDto[], summary: CsvImportSummaryDto): CsvGuestRowDto[] {
    const validRows: CsvGuestRowDto[] = [];
    const seenEmails = new Set<string>();

    data.forEach((row, index) => {
      const rowNumber = index + 2; // +2 because CSV is 1-indexed and we skip header
      const errors: string[] = [];

      // Validate email (required)
      if (!row.email || !row.email.trim()) {
        errors.push('Email is required');
      } else if (!this.isValidEmail(row.email.trim())) {
        errors.push('Invalid email format');
      } else {
        const normalizedEmail = row.email.trim().toLowerCase();
        if (seenEmails.has(normalizedEmail)) {
          errors.push('Duplicate email in CSV file');
        } else {
          seenEmails.add(normalizedEmail);
        }
      }

      // Validate status if provided
      if (row.status && !['INVITED', 'ACCEPTED', 'DECLINED'].includes(row.status.toUpperCase())) {
        errors.push('Status must be INVITED, ACCEPTED, or DECLINED');
      }

      if (errors.length > 0) {
        summary.skipped++;
        summary.errors.push({
          row: rowNumber,
          message: errors.join('; '),
        });
      } else {
        // Normalize the data
        validRows.push({
          email: row.email.trim().toLowerCase(),
          firstName: row.firstName?.trim() || null,
          lastName: row.lastName?.trim() || null,
          phone: row.phone?.trim() || null,
          company: row.company?.trim() || null,
          status: (row.status || 'INVITED').toUpperCase(),
          notes: row.notes?.trim() || null,
        });
      }
    });

    return validRows;
  }

  private isValidEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  private async getExistingEmails(emails: string[]): Promise<Set<string>> {
    const existing = await this.prisma.eventAttendee.findMany({
      where: {
        inviteEmail: {
          in: emails,
        },
      },
      select: {
        inviteEmail: true,
      },
    });

    return new Set(existing.map(attendee => attendee.inviteEmail.toLowerCase()));
  }

  private async performUpsertOperations(
    validRows: CsvGuestRowDto[],
    summary: CsvImportSummaryDto,
  ): Promise<void> {
    const existingEmails = await this.getExistingEmails(validRows.map(row => row.email));

    for (const row of validRows) {
      try {
        if (existingEmails.has(row.email)) {
          // Update existing
          await this.prisma.eventAttendee.updateMany({
            where: {
              inviteEmail: row.email,
            },
            data: {
              firstName: row.firstName,
              lastName: row.lastName,
              phone: row.phone,
              company: row.company,
              status: row.status,
              notes: row.notes,
              updatedAt: new Date(),
            },
          });
          summary.updated++;
        } else {
          // Create new - get the first available event
          const event = await this.prisma.event.findFirst();
          if (!event) {
            throw new Error('No events found in database');
          }
          
          await this.prisma.eventAttendee.create({
            data: {
              eventId: event.id,
              inviteEmail: row.email,
              firstName: row.firstName,
              lastName: row.lastName,
              phone: row.phone,
              company: row.company,
              status: row.status,
              notes: row.notes,
              invitedCount: 0,
            },
          });
          summary.created++;
        }
      } catch (error) {
        summary.skipped++;
        summary.errors.push({
          row: validRows.indexOf(row) + 2, // +2 for header and 0-indexing
          message: `Database error: ${error.message}`,
        });
      }
    }
  }

  async sendSingleInvite(attendeeId: string): Promise<InviteResponseDto> {
    const attendee = await this.prisma.eventAttendee.findUnique({
      where: { id: attendeeId },
      include: {
        event: {
          select: { name: true },
        },
      },
    });

    if (!attendee) {
      throw new NotFoundException(`Attendee with ID ${attendeeId} not found`);
    }

    const response: InviteResponseDto = {
      sent: 0,
      failed: [],
    };

    // Check rate limiting (1 email per minute per attendee)
    const oneMinuteAgo = new Date(Date.now() - 60 * 1000);
    if (attendee.lastInvitedAt && attendee.lastInvitedAt > oneMinuteAgo) {
      response.failed.push({
        id: attendeeId,
        reason: 'Rate limited (1 email per minute)',
      });
      return response;
    }

    const isSmtpConfigured = this.emailService.isSmtpConfigured();
    
    if (isSmtpConfigured) {
      const emailSent = await this.emailService.sendInvitationEmail(
        attendee.inviteEmail,
        attendee.firstName || undefined,
        attendee.event.name,
      );

      if (emailSent) {
        // Update counters only on successful send
        await this.prisma.eventAttendee.update({
          where: { id: attendeeId },
          data: {
            invitedCount: { increment: 1 },
            lastInvitedAt: new Date(),
          },
        });
        response.sent = 1;
      } else {
        response.failed.push({
          id: attendeeId,
          reason: 'Failed to send email',
        });
      }
    } else {
      // SMTP not configured - simulate and don't update counters
      response.sent = 1;
      response.simulated = true;
    }

    return response;
  }

  async sendBulkInvite(bulkInviteDto: BulkInviteDto): Promise<InviteResponseDto> {
    const response: InviteResponseDto = {
      sent: 0,
      failed: [],
    };

    let attendees;

    if (bulkInviteDto.attendeeIds && bulkInviteDto.attendeeIds.length > 0) {
      // Send to specific attendee IDs
      attendees = await this.prisma.eventAttendee.findMany({
        where: {
          id: { in: bulkInviteDto.attendeeIds },
        },
        include: {
          event: {
            select: { name: true },
          },
        },
      });
    } else if (bulkInviteDto.status) {
      // Send to all attendees with specific status
      attendees = await this.prisma.eventAttendee.findMany({
        where: {
          status: bulkInviteDto.status,
        },
        include: {
          event: {
            select: { name: true },
          },
        },
      });
    } else {
      throw new BadRequestException('Either attendeeIds or status must be provided');
    }

    const isSmtpConfigured = this.emailService.isSmtpConfigured();
    const oneMinuteAgo = new Date(Date.now() - 60 * 1000);

    for (const attendee of attendees) {
      // Check rate limiting
      if (attendee.lastInvitedAt && attendee.lastInvitedAt > oneMinuteAgo) {
        response.failed.push({
          id: attendee.id,
          reason: 'Rate limited (1 email per minute)',
        });
        continue;
      }

      if (isSmtpConfigured) {
        const emailSent = await this.emailService.sendInvitationEmail(
          attendee.inviteEmail,
          attendee.firstName || undefined,
          attendee.event.name,
        );

        if (emailSent) {
          // Update counters only on successful send
          await this.prisma.eventAttendee.update({
            where: { id: attendee.id },
            data: {
              invitedCount: { increment: 1 },
              lastInvitedAt: new Date(),
            },
          });
          response.sent++;
        } else {
          response.failed.push({
            id: attendee.id,
            reason: 'Failed to send email',
          });
        }
      } else {
        // SMTP not configured - simulate and don't update counters
        response.sent++;
        response.simulated = true;
      }
    }

    return response;
  }
}
