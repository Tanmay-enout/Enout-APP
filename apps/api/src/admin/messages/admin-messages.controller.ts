import {
  Controller,
  Get,
  Post,
  Body,
  UseGuards,
  Request,
} from '@nestjs/common';
import {
  ApiTags,
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard';
import { AdminOrHrGuard } from '../../auth/admin-or-hr.guard';
import { AdminMessagesService } from './admin-messages.service';
import { CreateBroadcastMessageDto, BroadcastMessageDto } from './dto/broadcast-message.dto';

@ApiTags('Admin - Broadcast Messages')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, AdminOrHrGuard)
@Controller('admin/messages')
export class AdminMessagesController {
  constructor(private readonly adminMessagesService: AdminMessagesService) {}

  @Get('sent')
  @ApiOperation({ summary: 'List all sent broadcast messages' })
  @ApiResponse({
    status: 200,
    description: 'List of sent messages',
    type: [BroadcastMessageDto],
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - invalid or missing JWT token',
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - Admin or HR role required',
  })
  async getSentMessages() {
    return this.adminMessagesService.getSentMessages();
  }

  @Get('drafts')
  @ApiOperation({ summary: 'List all draft messages (in-memory)' })
  @ApiResponse({
    status: 200,
    description: 'List of draft messages',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - invalid or missing JWT token',
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - Admin or HR role required',
  })
  async getDrafts() {
    return this.adminMessagesService.getDrafts();
  }

  @Post()
  @ApiOperation({ summary: 'Create and send broadcast message' })
  @ApiResponse({
    status: 201,
    description: 'Message created and sent successfully',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - invalid or missing JWT token',
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - Admin or HR role required',
  })
  async createAndSendMessage(
    @Body() createMessageDto: CreateBroadcastMessageDto,
    @Request() req: any,
  ) {
    const adminUserId = req.user.sub; // Get admin user ID from JWT
    return this.adminMessagesService.createAndSendMessage(createMessageDto, adminUserId);
  }
}
