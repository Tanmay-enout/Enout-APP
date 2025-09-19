import { ApiProperty } from '@nestjs/swagger';

export class GuestDto {
  @ApiProperty({
    description: 'Guest ID',
    example: 'cmfb1ohi90000moz7uzdwn7f6',
  })
  id: string;

  @ApiProperty({
    description: 'Guest email address',
    example: 'john.doe@example.com',
  })
  email: string;

  @ApiProperty({
    description: 'Guest first name',
    example: 'John',
    nullable: true,
  })
  firstName: string | null;

  @ApiProperty({
    description: 'Guest last name',
    example: 'Doe',
    nullable: true,
  })
  lastName: string | null;

  @ApiProperty({
    description: 'Guest phone number',
    example: '+1234567890',
    nullable: true,
  })
  phone: string | null;

  @ApiProperty({
    description: 'Guest company',
    example: 'Acme Corp',
    nullable: true,
  })
  company: string | null;

  @ApiProperty({
    description: 'Guest status',
    example: 'INVITED',
    enum: ['INVITED', 'ACCEPTED', 'DECLINED'],
  })
  status: string;

  @ApiProperty({
    description: 'Additional notes about the guest',
    example: 'VIP guest',
    nullable: true,
  })
  notes: string | null;

  @ApiProperty({
    description: 'Number of invitations sent',
    example: 2,
  })
  invitedCount: number;

  @ApiProperty({
    description: 'Last invitation timestamp',
    example: '2025-06-15T10:00:00Z',
    nullable: true,
  })
  lastInvitedAt: Date | null;

  @ApiProperty({
    description: 'Guest creation timestamp',
    example: '2025-06-15T09:00:00Z',
  })
  createdAt: Date;

  @ApiProperty({
    description: 'Last update timestamp',
    example: '2025-06-15T10:00:00Z',
  })
  updatedAt: Date;
}

export class GuestListResponseDto {
  @ApiProperty({
    description: 'List of guests',
    type: [GuestDto],
  })
  data: GuestDto[];

  @ApiProperty({
    description: 'Total number of guests matching the query',
    example: 150,
  })
  total: number;

  @ApiProperty({
    description: 'Current page number',
    example: 1,
  })
  page: number;

  @ApiProperty({
    description: 'Number of items per page',
    example: 20,
  })
  pageSize: number;

  @ApiProperty({
    description: 'Total number of pages',
    example: 8,
  })
  totalPages: number;
}



