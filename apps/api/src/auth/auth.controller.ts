import {
  Controller,
  Post,
  Get,
  Body,
  UseGuards,
  Request,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiBody,
} from '@nestjs/swagger';
import { AuthService } from './auth.service';
import { JwtAuthGuard } from './jwt-auth.guard';
import {
  RequestOtpDto,
  RequestOtpResponseDto,
} from './dto/request-otp.dto';
import {
  VerifyOtpDto,
  VerifyOtpResponseDto,
} from './dto/verify-otp.dto';
import {
  CheckEmailDto,
  CheckEmailResponseDto,
} from './dto/check-email.dto';
import { AuthUserDto } from './dto/auth-user.dto';

@ApiTags('Authentication')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('request-otp')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: 60000 } }) // 10 requests per minute (more generous for development)
  @ApiOperation({ summary: 'Request OTP for email authentication' })
  @ApiBody({ type: RequestOtpDto })
  @ApiResponse({
    status: 200,
    description: 'OTP request processed (always returns success)',
    type: RequestOtpResponseDto,
  })
  @ApiResponse({
    status: 429,
    description: 'Too many requests',
  })
  async requestOtp(@Body() requestOtpDto: RequestOtpDto): Promise<RequestOtpResponseDto> {
    return this.authService.requestOtp(requestOtpDto.email);
  }

  @Post('resend-otp')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 3, ttl: 60000 } }) // 3 requests per minute
  @ApiOperation({ summary: 'Resend OTP (same as request-otp)' })
  @ApiBody({ type: RequestOtpDto })
  @ApiResponse({
    status: 200,
    description: 'OTP resend processed (always returns success)',
    type: RequestOtpResponseDto,
  })
  @ApiResponse({
    status: 429,
    description: 'Too many requests',
  })
  async resendOtp(@Body() requestOtpDto: RequestOtpDto): Promise<RequestOtpResponseDto> {
    return this.authService.requestOtp(requestOtpDto.email);
  }

  @Post('verify-otp')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: 60000 } }) // 10 attempts per minute
  @ApiOperation({ summary: 'Verify OTP and authenticate user' })
  @ApiBody({ type: VerifyOtpDto })
  @ApiResponse({
    status: 200,
    description: 'OTP verified successfully, returns JWT tokens',
    type: VerifyOtpResponseDto,
  })
  @ApiResponse({
    status: 401,
    description: 'Invalid or expired verification code',
  })
  @ApiResponse({
    status: 429,
    description: 'Too many requests',
  })
  async verifyOtp(@Body() verifyOtpDto: VerifyOtpDto): Promise<VerifyOtpResponseDto> {
    return this.authService.verifyOtp(verifyOtpDto.email, verifyOtpDto.code);
  }

  @Post('check-email')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: 60000 } }) // 10 requests per minute
  @ApiOperation({ summary: 'Check if email is invited to events' })
  @ApiBody({ type: CheckEmailDto })
  @ApiResponse({
    status: 200,
    description: 'Email invitation status',
    type: CheckEmailResponseDto,
  })
  @ApiResponse({
    status: 429,
    description: 'Too many requests',
  })
  async checkEmail(@Body() checkEmailDto: CheckEmailDto): Promise<CheckEmailResponseDto> {
    return this.authService.checkEmailInvitation(checkEmailDto.email);
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get current authenticated user' })
  @ApiResponse({
    status: 200,
    description: 'Current user information',
    type: AuthUserDto,
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - invalid or missing JWT token',
  })
  async getMe(@Request() req): Promise<AuthUserDto> {
    return this.authService.getCurrentUser(req.user.id);
  }
}
