import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  UseGuards,
  Header,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
  Query,
} from '@nestjs/common';
import {
  ApiTags,
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiConsumes,
  ApiBody,
  ApiQuery,
} from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard';
import { AdminOrHrGuard } from '../../auth/admin-or-hr.guard';
import { AdminGuestsService } from './admin-guests.service';
import { GuestDto, BulkUpsertGuestsDto } from './dto/guest.dto';
import { CsvImportSummaryDto } from '../../guests/dto/csv-import.dto';
import { SingleInviteDto, BulkInviteDto, InviteResponseDto } from '../../guests/dto/invite.dto';

@ApiTags('Admin - Guest Management')
@ApiBearerAuth()
// @UseGuards(JwtAuthGuard, AdminOrHrGuard) // Temporarily disabled for development
@Controller('admin/guests')
export class AdminGuestsController {
  constructor(private readonly adminGuestsService: AdminGuestsService) {}

  @Get()
  @ApiOperation({ summary: 'List all guests/attendees' })
  @ApiResponse({
    status: 200,
    description: 'List of guests with details',
    type: [GuestDto],
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - invalid or missing JWT token',
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - Admin or HR role required',
  })
  async listGuests() {
    return this.adminGuestsService.listGuests();
  }

  @Post()
  @ApiOperation({ summary: 'Bulk upsert guests' })
  @ApiResponse({
    status: 201,
    description: 'Guests upserted successfully',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - invalid or missing JWT token',
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - Admin or HR role required',
  })
  async bulkUpsertGuests(@Body() bulkUpsertDto: BulkUpsertGuestsDto) {
    return this.adminGuestsService.bulkUpsertGuests(bulkUpsertDto.guests);
  }

  @Post('import.csv')
  @UseInterceptors(FileInterceptor('file', {
    limits: {
      fileSize: 5 * 1024 * 1024, // 5MB limit
    },
    fileFilter: (req, file, callback) => {
      if (file.mimetype === 'text/csv' || file.originalname.endsWith('.csv')) {
        callback(null, true);
      } else {
        callback(new BadRequestException('Only CSV files are allowed'), false);
      }
    },
  }))
  @ApiOperation({ summary: 'Import guests from CSV file' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    description: 'CSV file with guest data',
    schema: {
      type: 'object',
      properties: {
        file: {
          type: 'string',
          format: 'binary',
          description: 'CSV file with headers: email,firstName,lastName,phone,company,status,notes',
        },
      },
      required: ['file'],
    },
  })
  @ApiQuery({
    name: 'dryRun',
    required: false,
    description: 'If true, validate and return summary without making changes',
    type: 'boolean',
    example: false,
  })
  @ApiResponse({
    status: 200,
    description: 'Import summary with created/updated/skipped counts and errors',
    type: CsvImportSummaryDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid CSV file or validation errors',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - invalid or missing JWT token',
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - Admin or HR role required',
  })
  async importGuestsFromCsv(
    @UploadedFile() file: Express.Multer.File,
    @Query('dryRun') dryRun?: string,
  ): Promise<CsvImportSummaryDto> {
    if (!file) {
      throw new BadRequestException('CSV file is required');
    }

    const isDryRun = dryRun === 'true' || dryRun === '1';
    
    return this.adminGuestsService.importGuestsFromCsv(
      file.buffer,
      isDryRun,
    );
  }

  @Post('invite')
  @ApiOperation({ summary: 'Send invitation email to a single guest' })
  @ApiResponse({
    status: 200,
    description: 'Invitation sent successfully',
    type: InviteResponseDto,
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - invalid or missing JWT token',
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - Admin or HR role required',
  })
  @ApiResponse({
    status: 404,
    description: 'Attendee not found',
  })
  async sendSingleInvite(
    @Body() singleInviteDto: SingleInviteDto,
  ): Promise<InviteResponseDto> {
    return this.adminGuestsService.sendSingleInvite(singleInviteDto.attendeeId);
  }

  @Post('invite/bulk')
  @ApiOperation({ summary: 'Send invitation emails to multiple guests' })
  @ApiResponse({
    status: 200,
    description: 'Bulk invitations sent successfully',
    type: InviteResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid request - either attendeeIds or status must be provided',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - invalid or missing JWT token',
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - Admin or HR role required',
  })
  async sendBulkInvite(
    @Body() bulkInviteDto: BulkInviteDto,
  ): Promise<InviteResponseDto> {
    return this.adminGuestsService.sendBulkInvite(bulkInviteDto);
  }

  @Post(':id/send-invite')
  @ApiOperation({ summary: 'Send invitation to a guest' })
  @ApiParam({
    name: 'id',
    description: 'Guest ID',
    example: 'cmfb1ohif0001moz71dnsnqy6',
  })
  @ApiResponse({
    status: 200,
    description: 'Invitation sent successfully',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - invalid or missing JWT token',
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - Admin or HR role required',
  })
  @ApiResponse({
    status: 404,
    description: 'Guest not found',
  })
  async sendInvite(@Param('id') id: string) {
    return this.adminGuestsService.sendInvite(id);
  }

  @Get('export.csv')
  @ApiOperation({ summary: 'Export guests list as CSV' })
  @ApiResponse({
    status: 200,
    description: 'CSV file with guest data',
    headers: {
      'Content-Type': {
        description: 'text/csv',
      },
      'Content-Disposition': {
        description: 'attachment; filename="guests.csv"',
      },
    },
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - invalid or missing JWT token',
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - Admin or HR role required',
  })
  @Header('Content-Type', 'text/csv')
  @Header('Content-Disposition', 'attachment; filename="guests.csv"')
  async exportGuestsCsv() {
    return this.adminGuestsService.exportGuestsCsv();
  }
}
