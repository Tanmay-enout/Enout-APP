import { ApiProperty } from '@nestjs/swagger';
import { IsArray, IsString, IsNotEmpty, ArrayMinSize } from 'class-validator';

export class SendMessageDto {
  @ApiProperty({
    description: 'List of attendee IDs to send the message to',
    example: ['cmfb1ohi90000moz7uzdwn7f6', 'cmfb1ohi90000moz7uzdwn7f7'],
    type: [String],
  })
  @IsArray()
  @ArrayMinSize(1, { message: 'At least one attendee ID must be provided' })
  @IsString({ each: true })
  @IsNotEmpty({ each: true })
  attendeeIds: string[];
}


