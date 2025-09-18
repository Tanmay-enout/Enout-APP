import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';

@ApiTags('Version')
@Controller()
export class VersionController {
  @Get('version')
  @ApiOperation({ summary: 'Get API version' })
  @ApiResponse({ status: 200, description: 'Returns API version' })
  getVersion(): { version: string } {
    const packageJson = require('../../package.json');
    return { version: packageJson.version };
  }
}
