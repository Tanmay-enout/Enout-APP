import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Param,
  Query,
  Body,
  UseGuards,
  Request,
} from '@nestjs/common';
import {
  ApiTags,
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiQuery,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AdminOrHrGuard } from '../auth/admin-or-hr.guard';
import { BroadcastService } from './broadcast.service';
import { StorageService } from './storage.service';
import { CreateMessageDto } from './dto/create-message.dto';
import { UpdateMessageDto } from './dto/update-message.dto';
import { SendMessageDto } from './dto/send-message.dto';
import { MessageQueryDto } from './dto/message-query.dto';
import { 
  MessageDto, 
  MessageListResponseDto, 
  SendMessageResponseDto,
  MessageAttachmentDto 
} from './dto/message-response.dto';
import { PresignedUploadRequestDto, PresignedUploadResponseDto, PresignedDownloadResponseDto } from './dto/presigned-upload.dto';
import { AttachFileDto } from './dto/attach-file.dto';

@ApiTags('Broadcast')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, AdminOrHrGuard)
@Controller('events/:eventId/messages')
export class BroadcastController {
  constructor(
    private readonly broadcastService: BroadcastService,
    private readonly storageService: StorageService,
  ) {}

  @Post()
  @ApiOperation({ summary: 'Create a new draft message' })
  @ApiParam({
    name: 'eventId',
    description: 'Event ID',
    example: 'cmfb1ohi90000moz7uzdwn7f6',
  })
  @ApiResponse({
    status: 201,
    description: 'Draft message created successfully',
    type: MessageDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid request data',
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
  async createDraft(
    @Param('eventId') eventId: string,
    @Body() createMessageDto: CreateMessageDto,
    @Request() req: any,
  ): Promise<MessageDto> {
    return this.broadcastService.createDraft(eventId, createMessageDto, req.user.id);
  }

  @Put(':messageId')
  @ApiOperation({ summary: 'Update a draft message' })
  @ApiParam({
    name: 'eventId',
    description: 'Event ID',
    example: 'cmfb1ohi90000moz7uzdwn7f6',
  })
  @ApiParam({
    name: 'messageId',
    description: 'Message ID',
    example: 'cmfb1ohi90000moz7uzdwn7f7',
  })
  @ApiResponse({
    status: 200,
    description: 'Draft message updated successfully',
    type: MessageDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid request data',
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
    description: 'Draft message not found',
  })
  async updateDraft(
    @Param('eventId') eventId: string,
    @Param('messageId') messageId: string,
    @Body() updateMessageDto: UpdateMessageDto,
  ): Promise<MessageDto> {
    return this.broadcastService.updateDraft(eventId, messageId, updateMessageDto);
  }

  @Delete(':messageId')
  @ApiOperation({ summary: 'Delete a draft message' })
  @ApiParam({
    name: 'eventId',
    description: 'Event ID',
    example: 'cmfb1ohi90000moz7uzdwn7f6',
  })
  @ApiParam({
    name: 'messageId',
    description: 'Message ID',
    example: 'cmfb1ohi90000moz7uzdwn7f7',
  })
  @ApiResponse({
    status: 204,
    description: 'Draft message deleted successfully',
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
    description: 'Draft message not found',
  })
  async deleteDraft(
    @Param('eventId') eventId: string,
    @Param('messageId') messageId: string,
  ): Promise<void> {
    return this.broadcastService.deleteDraft(eventId, messageId);
  }

  @Get()
  @ApiOperation({ summary: 'List messages for a specific event with filtering and pagination' })
  @ApiParam({
    name: 'eventId',
    description: 'Event ID',
    example: 'cmfb1ohi90000moz7uzdwn7f6',
  })
  @ApiQuery({
    name: 'status',
    required: false,
    description: 'Filter by message status',
    enum: ['DRAFT', 'SENT', 'FAILED'],
    example: 'DRAFT',
  })
  @ApiQuery({
    name: 'search',
    required: false,
    description: 'Search term for subject or body',
    example: 'event update',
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
    enum: ['createdAt', 'updatedAt', 'subject', 'status'],
    example: 'createdAt',
  })
  @ApiQuery({
    name: 'order',
    required: false,
    description: 'Sort order',
    enum: ['asc', 'desc'],
    example: 'desc',
  })
  @ApiResponse({
    status: 200,
    description: 'List of messages with pagination metadata',
    type: MessageListResponseDto,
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
  async listMessages(
    @Param('eventId') eventId: string,
    @Query() query: MessageQueryDto,
  ): Promise<MessageListResponseDto> {
    return this.broadcastService.listMessages(eventId, query);
  }

  @Get(':messageId')
  @ApiOperation({ summary: 'Get a specific message with recipients and attachments' })
  @ApiParam({
    name: 'eventId',
    description: 'Event ID',
    example: 'cmfb1ohi90000moz7uzdwn7f6',
  })
  @ApiParam({
    name: 'messageId',
    description: 'Message ID',
    example: 'cmfb1ohi90000moz7uzdwn7f7',
  })
  @ApiResponse({
    status: 200,
    description: 'Message details with recipients and attachments',
    type: MessageDto,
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
    description: 'Message not found',
  })
  async getMessage(
    @Param('eventId') eventId: string,
    @Param('messageId') messageId: string,
  ): Promise<MessageDto> {
    return this.broadcastService.getMessage(eventId, messageId);
  }

  @Post(':messageId/send')
  @Throttle({ default: { limit: 10, ttl: 60000 } }) // 10 sends per minute
  @ApiOperation({ summary: 'Send a draft message to specified attendees' })
  @ApiParam({
    name: 'eventId',
    description: 'Event ID',
    example: 'cmfb1ohi90000moz7uzdwn7f6',
  })
  @ApiParam({
    name: 'messageId',
    description: 'Message ID',
    example: 'cmfb1ohi90000moz7uzdwn7f7',
  })
  @ApiResponse({
    status: 200,
    description: 'Message sent successfully',
    type: SendMessageResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid request - invalid attendee IDs or message not found',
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
    description: 'Draft message not found',
  })
  @ApiResponse({
    status: 429,
    description: 'Too many requests - rate limited',
  })
  async sendMessage(
    @Param('eventId') eventId: string,
    @Param('messageId') messageId: string,
    @Body() sendMessageDto: SendMessageDto,
  ): Promise<SendMessageResponseDto> {
    return this.broadcastService.sendMessage(eventId, messageId, sendMessageDto);
  }

  @Post(':messageId/attachments/presigned-upload')
  @ApiOperation({ summary: 'Generate presigned URL for file upload' })
  @ApiParam({
    name: 'eventId',
    description: 'Event ID',
    example: 'cmfb1ohi90000moz7uzdwn7f6',
  })
  @ApiParam({
    name: 'messageId',
    description: 'Message ID',
    example: 'cmfb1ohi90000moz7uzdwn7f7',
  })
  @ApiResponse({
    status: 200,
    description: 'Presigned upload URL generated successfully',
    type: PresignedUploadResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid request data or storage not configured',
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
    description: 'Draft message not found',
  })
  async generatePresignedUpload(
    @Param('eventId') eventId: string,
    @Param('messageId') messageId: string,
    @Body() presignedUploadRequest: PresignedUploadRequestDto,
  ): Promise<PresignedUploadResponseDto> {
    // Verify message exists and is a draft
    await this.broadcastService.getMessage(eventId, messageId);
    
    return this.storageService.generatePresignedUpload(messageId, presignedUploadRequest);
  }

  @Post(':messageId/attachments')
  @ApiOperation({ summary: 'Attach an uploaded file to a draft message' })
  @ApiParam({
    name: 'eventId',
    description: 'Event ID',
    example: 'cmfb1ohi90000moz7uzdwn7f6',
  })
  @ApiParam({
    name: 'messageId',
    description: 'Message ID',
    example: 'cmfb1ohi90000moz7uzdwn7f7',
  })
  @ApiResponse({
    status: 201,
    description: 'File attached to draft message successfully',
    type: MessageAttachmentDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid request data',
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
    description: 'Draft message not found',
  })
  async attachFileToDraft(
    @Param('eventId') eventId: string,
    @Param('messageId') messageId: string,
    @Body() attachFileDto: AttachFileDto,
  ): Promise<MessageAttachmentDto> {
    return this.broadcastService.attachFileToDraft(eventId, messageId, attachFileDto);
  }

  @Delete(':messageId/attachments/:attachmentId')
  @ApiOperation({ summary: 'Remove an attachment from a draft message' })
  @ApiParam({
    name: 'eventId',
    description: 'Event ID',
    example: 'cmfb1ohi90000moz7uzdwn7f6',
  })
  @ApiParam({
    name: 'messageId',
    description: 'Message ID',
    example: 'cmfb1ohi90000moz7uzdwn7f7',
  })
  @ApiParam({
    name: 'attachmentId',
    description: 'Attachment ID',
    example: 'cmfb1ohi90000moz7uzdwn7f8',
  })
  @ApiResponse({
    status: 204,
    description: 'Attachment removed successfully',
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
    description: 'Draft message or attachment not found',
  })
  async removeAttachmentFromDraft(
    @Param('eventId') eventId: string,
    @Param('messageId') messageId: string,
    @Param('attachmentId') attachmentId: string,
  ): Promise<void> {
    return this.broadcastService.removeAttachmentFromDraft(eventId, messageId, attachmentId);
  }

  @Get('attachments/:storageKey/download')
  @ApiOperation({ summary: 'Generate presigned URL for file download' })
  @ApiParam({
    name: 'eventId',
    description: 'Event ID',
    example: 'cmfb1ohi90000moz7uzdwn7f6',
  })
  @ApiParam({
    name: 'storageKey',
    description: 'Storage key of the file to download',
    example: 'messages/msg-123/uuid-filename.pdf',
  })
  @ApiResponse({
    status: 200,
    description: 'Presigned download URL generated successfully',
    type: PresignedDownloadResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid storage key or storage not configured',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - invalid or missing JWT token',
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - Admin or HR role required',
  })
  async generatePresignedDownload(
    @Param('storageKey') storageKey: string,
  ): Promise<PresignedDownloadResponseDto> {
    return this.storageService.generatePresignedDownload(storageKey);
  }
}
