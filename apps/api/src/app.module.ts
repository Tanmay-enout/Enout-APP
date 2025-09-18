import { Module } from '@nestjs/common';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaService } from './prisma.service';
import { HealthController } from './health/health.controller';
import { VersionController } from './version/version.controller';
import { EventsController } from './events/events.controller';
import { EventsService } from './events/events.service';
import { AuthModule } from './auth/auth.module';
import { MessagesModule } from './messages/messages.module';
import { AdminModule } from './admin/admin.module';
import { SessionsModule } from './sessions/sessions.module';
import { GuestsModule } from './guests/guests.module';
import { BroadcastModule } from './broadcast/broadcast.module';

@Module({
  imports: [
    ThrottlerModule.forRoot([{
      ttl: 60000, // 1 minute in milliseconds
      limit: 100, // 100 requests per minute (more generous for development)
    }]),
    AuthModule,
    MessagesModule,
    AdminModule,
    SessionsModule,
    GuestsModule,
    BroadcastModule,
  ],
  controllers: [AppController, HealthController, VersionController, EventsController],
  providers: [
    AppService,
    PrismaService,
    EventsService,
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}
