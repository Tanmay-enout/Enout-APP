import { Module } from '@nestjs/common';
import { PassportModule } from '@nestjs/passport';
import { PrismaService } from '../../prisma.service';
import { AdminScheduleController } from './admin-schedule.controller';
import { AdminScheduleService } from './admin-schedule.service';

@Module({
  imports: [PassportModule],
  controllers: [AdminScheduleController],
  providers: [AdminScheduleService, PrismaService],
  exports: [AdminScheduleService],
})
export class AdminScheduleModule {}
