import { Module } from '@nestjs/common';
import { PassportModule } from '@nestjs/passport';
import { PrismaService } from '../../prisma.service';
import { AdminGuestsController } from './admin-guests.controller';
import { AdminGuestsService } from './admin-guests.service';
import { AuthModule } from '../../auth/auth.module';

@Module({
  imports: [PassportModule, AuthModule],
  controllers: [AdminGuestsController],
  providers: [AdminGuestsService, PrismaService],
  exports: [AdminGuestsService],
})
export class AdminGuestsModule {}
