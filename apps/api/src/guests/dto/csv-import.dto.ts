import { ApiProperty } from '@nestjs/swagger';

export class CsvImportErrorDto {
  @ApiProperty({
    description: 'Row number where the error occurred',
    example: 3,
  })
  row: number;

  @ApiProperty({
    description: 'Error message',
    example: 'Email is required',
  })
  message: string;
}

export class CsvImportSummaryDto {
  @ApiProperty({
    description: 'Number of records created',
    example: 5,
  })
  created: number;

  @ApiProperty({
    description: 'Number of records updated',
    example: 2,
  })
  updated: number;

  @ApiProperty({
    description: 'Number of records skipped due to errors',
    example: 1,
  })
  skipped: number;

  @ApiProperty({
    description: 'List of validation errors',
    type: [CsvImportErrorDto],
  })
  errors: CsvImportErrorDto[];

  @ApiProperty({
    description: 'Whether this was a dry run (no actual changes made)',
    example: false,
  })
  dryRun: boolean;
}

export class CsvGuestRowDto {
  email: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
  company?: string;
  status?: string;
  notes?: string;
}



