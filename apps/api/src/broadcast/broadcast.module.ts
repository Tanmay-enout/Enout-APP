import { Module } from '@nestjs/common';
import { BroadcastController } from './broadcast.controller';
import { BroadcastService } from './broadcast.service';
import { StorageService } from './storage.service';
import { PrismaService } from '../prisma.service';
import { EmailService } from '../auth/email.service';

@Module({
  controllers: [BroadcastController],
  providers: [BroadcastService, StorageService, PrismaService, EmailService],
  exports: [BroadcastService, StorageService],
})
export class BroadcastModule {}
