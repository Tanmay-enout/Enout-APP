import { Module } from '@nestjs/common';
import { PassportModule } from '@nestjs/passport';
import { PrismaService } from '../../prisma.service';
import { AdminRoomingController } from './admin-rooming.controller';
import { AdminRoomingService } from './admin-rooming.service';

@Module({
  imports: [PassportModule],
  controllers: [AdminRoomingController],
  providers: [AdminRoomingService, PrismaService],
  exports: [AdminRoomingService],
})
export class AdminRoomingModule {}
