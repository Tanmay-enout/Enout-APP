import { Module } from '@nestjs/common';
import { PassportModule } from '@nestjs/passport';
import { PrismaService } from '../prisma.service';

// Import admin feature modules
import { AdminScheduleModule } from './schedule/admin-schedule.module';
import { AdminGuestsModule } from './guests/admin-guests.module';
import { AdminMessagesModule } from './messages/admin-messages.module';
import { AdminRoomingModule } from './rooming/admin-rooming.module';
import { AdminProbeController } from './admin-probe.controller';

@Module({
  imports: [
    PassportModule,
    AdminScheduleModule,
    AdminGuestsModule,
    AdminMessagesModule,
    AdminRoomingModule,
  ],
  controllers: [AdminProbeController],
  providers: [PrismaService],
  exports: [PrismaService],
})
export class AdminModule {}
