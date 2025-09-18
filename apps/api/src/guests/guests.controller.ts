import {
  Controller,
  Get,
  Post,
  Param,
  Query,
  UseGuards,
  Res,
  Header,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
  Body,
} from '@nestjs/common';
import {
  ApiTags,
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiQuery,
  ApiConsumes,
  ApiBody,
} from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';
import { Response } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AdminOrHrGuard } from '../auth/admin-or-hr.guard';
import { GuestsService } from './guests.service';
import { GuestQueryDto } from './dto/guest-query.dto';
import { GuestListResponseDto } from './dto/guest-response.dto';
import { CsvImportSummaryDto } from './dto/csv-import.dto';
import { SingleInviteDto, BulkInviteDto, InviteResponseDto } from './dto/invite.dto';

@ApiTags('Guests')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, AdminOrHrGuard)
@Controller('events/:eventId/guests')
export class GuestsController {
  constructor(private readonly guestsService: GuestsService) {}

  @Get()
  @ApiOperation({ summary: 'List guests for a specific event with filtering and pagination' })
  @ApiParam({
    name: 'eventId',
    description: 'Event ID',
    example: 'cmfb1ohi90000moz7uzdwn7f6',
  })
  @ApiQuery({
    name: 'search',
    required: false,
    description: 'Search term for name or email',
    example: 'john@example.com',
  })
  @ApiQuery({
    name: 'status',
    required: false,
    description: 'Filter by guest status',
    enum: ['INVITED', 'ACCEPTED', 'DECLINED'],
    example: 'INVITED',
  })
  @ApiQuery({
    name: 'page',
    required: false,
    description: 'Page number (1-based)',
    example: 1,
  })
  @ApiQuery({
    name: 'pageSize',
    required: false,
    description: 'Number of items per page',
    example: 20,
  })
  @ApiQuery({
    name: 'sort',
    required: false,
    description: 'Field to sort by',
    enum: ['name', 'email', 'status', 'createdAt'],
    example: 'name',
  })
  @ApiQuery({
    name: 'order',
    required: false,
    description: 'Sort order',
    enum: ['asc', 'desc'],
    example: 'asc',
  })
  @ApiResponse({
    status: 200,
    description: 'List of guests with pagination metadata',
    type: GuestListResponseDto,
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
    description: 'Event not found',
  })
  async listGuests(
    @Param('eventId') eventId: string,
    @Query() query: any,
  ): Promise<any> {
    return this.guestsService.findGuestsByEventId(eventId, query);
  }

  @Get('export.csv')
  @ApiOperation({ summary: 'Export guests to CSV for a specific event' })
  @ApiParam({
    name: 'eventId',
    description: 'Event ID',
    example: 'cmfb1ohi90000moz7uzdwn7f6',
  })
  @ApiQuery({
    name: 'search',
    required: false,
    description: 'Search term for name or email',
    example: 'john@example.com',
  })
  @ApiQuery({
    name: 'status',
    required: false,
    description: 'Filter by guest status',
    enum: ['INVITED', 'ACCEPTED', 'DECLINED'],
    example: 'INVITED',
  })
  @ApiResponse({
    status: 200,
    description: 'CSV file with guest data',
    content: {
      'text/csv': {
        schema: {
          type: 'string',
          example: 'email,firstName,lastName,phone,company,status,notes\njohn@example.com,John,Doe,+1234567890,Acme Corp,INVITED,VIP guest',
        },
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
  @ApiResponse({
    status: 404,
    description: 'Event not found',
  })
  @Header('Content-Type', 'text/csv')
  @Header('Content-Disposition', 'attachment; filename="guests.csv"')
  async exportGuestsToCsv(
    @Param('eventId') eventId: string,
    @Query() query: any,
    @Res() res: Response,
  ): Promise<void> {
    const csvContent = await this.guestsService.exportGuestsToCsv(eventId, query);
    
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="guests-${eventId}.csv"`);
    res.send(csvContent);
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
  @ApiParam({
    name: 'eventId',
    description: 'Event ID',
    example: 'cmfb1ohi90000moz7uzdwn7f6',
  })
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
        dryRun: {
          type: 'boolean',
          description: 'If true, validate and return summary without making changes',
          default: false,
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
  @ApiResponse({
    status: 404,
    description: 'Event not found',
  })
  async importGuestsFromCsv(
    @Param('eventId') eventId: string,
    @UploadedFile() file: Express.Multer.File,
    @Query('dryRun') dryRun?: string,
  ): Promise<CsvImportSummaryDto> {
    if (!file) {
      throw new BadRequestException('CSV file is required');
    }

    const isDryRun = dryRun === 'true' || dryRun === '1';
    
    return this.guestsService.importGuestsFromCsv(
      eventId,
      file.buffer,
      isDryRun,
    );
  }

  @Post('invite')
  @ApiOperation({ summary: 'Send invitation email to a single guest' })
  @ApiParam({
    name: 'eventId',
    description: 'Event ID',
    example: 'cmfb1ohi90000moz7uzdwn7f6',
  })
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
    @Param('eventId') eventId: string,
    @Body() singleInviteDto: SingleInviteDto,
  ): Promise<InviteResponseDto> {
    return this.guestsService.sendSingleInvite(singleInviteDto.attendeeId);
  }

  @Post('invite/bulk')
  @ApiOperation({ summary: 'Send invitation emails to multiple guests' })
  @ApiParam({
    name: 'eventId',
    description: 'Event ID',
    example: 'cmfb1ohi90000moz7uzdwn7f6',
  })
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
  @ApiResponse({
    status: 404,
    description: 'Event not found',
  })
  async sendBulkInvite(
    @Param('eventId') eventId: string,
    @Body() bulkInviteDto: BulkInviteDto,
  ): Promise<InviteResponseDto> {
    return this.guestsService.sendBulkInvite(eventId, bulkInviteDto);
  }
}
