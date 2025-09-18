import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsEmail, IsNotEmpty, IsOptional } from 'class-validator';

export class GuestDto {
  @ApiProperty({
    description: 'Guest ID',
    example: 'cmfb1ohif0001moz71dnsnqy6',
  })
  id: string;

  @ApiPropertyOptional({
    description: 'Guest first name',
    example: 'John',
  })
  firstName?: string;

  @ApiPropertyOptional({
    description: 'Guest phone number',
    example: '+1234567890',
  })
  phone?: string;

  @ApiProperty({
    description: 'Guest email address',
    example: 'john.doe@example.com',
  })
  email: string;

  @ApiProperty({
    description: 'Invitation status',
    example: 'INVITED',
    enum: ['INVITED', 'ACCEPTED', 'DECLINED'],
  })
  status: string;
}

export class BulkUpsertGuestDto {
  @ApiProperty({
    description: 'Guest email address',
    example: 'john.doe@example.com',
  })
  @IsEmail()
  @IsNotEmpty()
  email: string;

  @ApiPropertyOptional({
    description: 'Guest first name',
    example: 'John',
  })
  @IsOptional()
  @IsString()
  firstName?: string;

  @ApiPropertyOptional({
    description: 'Guest phone number',
    example: '+1234567890',
  })
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiPropertyOptional({
    description: 'Country code',
    example: 'US',
  })
  @IsOptional()
  @IsString()
  countryCode?: string;
}

export class BulkUpsertGuestsDto {
  @ApiProperty({
    description: 'Array of guests to upsert',
    type: [BulkUpsertGuestDto],
  })
  @IsNotEmpty()
  guests: BulkUpsertGuestDto[];
}
