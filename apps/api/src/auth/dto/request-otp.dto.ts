import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty } from 'class-validator';

export class RequestOtpDto {
  @ApiProperty({
    description: 'Email address to send OTP to',
    example: 'user@example.com',
  })
  @IsEmail()
  @IsNotEmpty()
  email: string;
}

export class RequestOtpResponseDto {
  @ApiProperty({ example: true })
  ok: boolean;

  @ApiProperty({ 
    example: '123456',
    description: 'OTP code for development (only when DEV_EXPOSE_OTP=true and not in production)',
    required: false 
  })
  debugCode?: string;
}
