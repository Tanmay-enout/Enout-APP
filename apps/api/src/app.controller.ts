import { Controller, Get } from '@nestjs/common';
import { AppService } from './app.service';
import { ApiResponse } from '@enout/types';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  getHello(): ApiResponse<string> {
    return this.appService.getHello();
  }

  @Get('health')
  getHealth(): ApiResponse<{ status: string; timestamp: string }> {
    return this.appService.getHealth();
  }
}
