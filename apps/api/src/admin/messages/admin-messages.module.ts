import { Module } from '@nestjs/common';
import { PassportModule } from '@nestjs/passport';
import { PrismaService } from '../../prisma.service';
import { AdminMessagesController } from './admin-messages.controller';
import { AdminMessagesService } from './admin-messages.service';

@Module({
  imports: [PassportModule],
  controllers: [AdminMessagesController],
  providers: [AdminMessagesService, PrismaService],
  exports: [AdminMessagesService],
})
export class AdminMessagesModule {}
