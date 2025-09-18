import { Injectable } from '@nestjs/common';
import { ApiResponse } from '@enout/types';

@Injectable()
export class AppService {
  getHello(): ApiResponse<string> {
    return {
      success: true,
      data: 'Hello from Enout API!',
      message: 'API is running successfully'
    };
  }

  getHealth(): ApiResponse<{ status: string; timestamp: string }> {
    return {
      success: true,
      data: {
        status: 'healthy',
        timestamp: new Date().toISOString()
      },
      message: 'API health check passed'
    };
  }
}
