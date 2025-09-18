import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { GuestQueryDto, GuestSortField, SortOrder } from './dto/guest-query.dto';
import { GuestListResponseDto, GuestDto } from './dto/guest-response.dto';
import { CsvImportSummaryDto, CsvImportErrorDto, CsvGuestRowDto } from './dto/csv-import.dto';
import { InviteResponseDto, InviteErrorDto, BulkInviteDto, InviteStatus } from './dto/invite.dto';
import { EmailService } from '../auth/email.service';
import * as csv from 'fast-csv';
import { Readable } from 'stream';

@Injectable()
export class GuestsService {
  constructor(
    private prisma: PrismaService,
    private emailService: EmailService,
  ) {}

  async findGuestsByEventId(
    eventId: string,
    query: any,
  ): Promise<any> {
    // Verify event exists
    const event = await this.prisma.event.findUnique({
      where: { id: eventId },
    });

    if (!event) {
      throw new NotFoundException(`Event with ID ${eventId} not found`);
    }

    const {
      search,
      status,
      page = 1,
      pageSize = 20,
      sort = GuestSortField.NAME,
      order = SortOrder.ASC,
    } = query;

    // Build where clause
    const where: any = {
      eventId,
    };

    if (status) {
      where.status = status;
    }

    if (search) {
      where.OR = [
        {
          inviteEmail: {
            contains: search,
            mode: 'insensitive',
          },
        },
        {
          firstName: {
            contains: search,
            mode: 'insensitive',
          },
        },
        {
          lastName: {
            contains: search,
            mode: 'insensitive',
          },
        },
        {
          company: {
            contains: search,
            mode: 'insensitive',
          },
        },
      ];
    }

    // Build orderBy clause
    let orderBy: any = {};
    switch (sort) {
      case GuestSortField.NAME:
        orderBy = [
          { firstName: order },
          { lastName: order },
        ];
        break;
      case GuestSortField.EMAIL:
        orderBy = { inviteEmail: order };
        break;
      case GuestSortField.STATUS:
        orderBy = { status: order };
        break;
      case GuestSortField.CREATED_AT:
        orderBy = { createdAt: order };
        break;
      default:
        orderBy = { firstName: order };
    }

    // Calculate pagination
    const skip = (page - 1) * pageSize;

    // Execute queries in parallel
    const [guests, total] = await Promise.all([
      this.prisma.eventAttendee.findMany({
        where,
        orderBy,
        skip,
        take: pageSize,
        select: {
          id: true,
          inviteEmail: true,
          firstName: true,
          lastName: true,
          phone: true,
          company: true,
          status: true,
          notes: true,
          invitedCount: true,
          lastInvitedAt: true,
          createdAt: true,
          updatedAt: true,
        },
      }),
      this.prisma.eventAttendee.count({ where }),
    ]);

    // Transform to response format
    const data: GuestDto[] = guests.map((guest) => ({
      id: guest.id,
      email: guest.inviteEmail,
      firstName: guest.firstName,
      lastName: guest.lastName,
      phone: guest.phone,
      company: guest.company,
      status: guest.status,
      notes: guest.notes,
      invitedCount: guest.invitedCount,
      lastInvitedAt: guest.lastInvitedAt,
      createdAt: guest.createdAt,
      updatedAt: guest.updatedAt,
    }));

    const totalPages = Math.ceil(total / pageSize);

    return {
      data,
      total,
      page,
      pageSize,
      totalPages,
    };
  }

  async exportGuestsToCsv(eventId: string, query: any): Promise<string> {
    // Verify event exists
    const event = await this.prisma.event.findUnique({
      where: { id: eventId },
    });

    if (!event) {
      throw new NotFoundException(`Event with ID ${eventId} not found`);
    }

    const { search, status } = query;

    // Build where clause (same as list query but without pagination)
    const where: any = {
      eventId,
    };

    if (status) {
      where.status = status;
    }

    if (search) {
      where.OR = [
        {
          inviteEmail: {
            contains: search,
            mode: 'insensitive',
          },
        },
        {
          firstName: {
            contains: search,
            mode: 'insensitive',
          },
        },
        {
          lastName: {
            contains: search,
            mode: 'insensitive',
          },
        },
        {
          company: {
            contains: search,
            mode: 'insensitive',
          },
        },
      ];
    }

    // Get all guests matching the query
    const guests = await this.prisma.eventAttendee.findMany({
      where,
      orderBy: [
        { firstName: 'asc' },
        { lastName: 'asc' },
      ],
      select: {
        inviteEmail: true,
        firstName: true,
        lastName: true,
        phone: true,
        company: true,
        status: true,
        notes: true,
      },
    });

    // Generate CSV content
    const headers = ['email', 'firstName', 'lastName', 'phone', 'company', 'status', 'notes'];
    const csvRows = [headers.join(',')];

    for (const guest of guests) {
      const row = [
        this.escapeCsvField(guest.inviteEmail),
        this.escapeCsvField(guest.firstName || ''),
        this.escapeCsvField(guest.lastName || ''),
        this.escapeCsvField(guest.phone || ''),
        this.escapeCsvField(guest.company || ''),
        this.escapeCsvField(guest.status),
        this.escapeCsvField(guest.notes || ''),
      ];
      csvRows.push(row.join(','));
    }

    return csvRows.join('\n');
  }

  private escapeCsvField(field: string): string {
    if (!field) return '';
    
    // If field contains comma, quote, or newline, wrap in quotes and escape quotes
    if (field.includes(',') || field.includes('"') || field.includes('\n')) {
      return `"${field.replace(/"/g, '""')}"`;
    }
    
    return field;
  }

  async importGuestsFromCsv(
    eventId: string,
    csvBuffer: Buffer,
    dryRun: boolean = false,
  ): Promise<CsvImportSummaryDto> {
    // Verify event exists
    const event = await this.prisma.event.findUnique({
      where: { id: eventId },
    });

    if (!event) {
      throw new NotFoundException(`Event with ID ${eventId} not found`);
    }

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
        const existingEmails = await this.getExistingEmails(eventId, validatedData.map(row => row.email));
        
        for (const row of validatedData) {
          if (existingEmails.has(row.email.toLowerCase())) {
            summary.updated++;
          } else {
            summary.created++;
          }
        }
      } else {
        // Actually perform the upsert operations
        await this.performUpsertOperations(eventId, validatedData, summary);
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

  private async getExistingEmails(eventId: string, emails: string[]): Promise<Set<string>> {
    const existing = await this.prisma.eventAttendee.findMany({
      where: {
        eventId,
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
    eventId: string,
    validRows: CsvGuestRowDto[],
    summary: CsvImportSummaryDto,
  ): Promise<void> {
    const existingEmails = await this.getExistingEmails(eventId, validRows.map(row => row.email));

    for (const row of validRows) {
      try {
        if (existingEmails.has(row.email)) {
          // Update existing
          await this.prisma.eventAttendee.updateMany({
            where: {
              eventId,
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
          // Create new
          await this.prisma.eventAttendee.create({
            data: {
              eventId,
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

  async sendBulkInvite(
    eventId: string,
    bulkInviteDto: BulkInviteDto,
  ): Promise<InviteResponseDto> {
    // Verify event exists
    const event = await this.prisma.event.findUnique({
      where: { id: eventId },
    });

    if (!event) {
      throw new NotFoundException(`Event with ID ${eventId} not found`);
    }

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
          eventId,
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
          eventId,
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
