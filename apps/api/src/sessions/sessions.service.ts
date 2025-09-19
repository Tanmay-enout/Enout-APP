import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { CreateSessionDto } from './dto/create-session.dto';
import { UpdateSessionDto } from './dto/update-session.dto';

@Injectable()
export class SessionsService {
  constructor(private prisma: PrismaService) {}

  async findAllByEventId(eventId: string) {
    return this.prisma.session.findMany({
      where: {
        eventId,
      },
      orderBy: {
        startAt: 'asc',
      },
    });
  }

  async findOneByIdAndEventId(id: string, eventId: string) {
    const session = await this.prisma.session.findFirst({
      where: {
        id,
        eventId,
      },
    });

    if (!session) {
      throw new NotFoundException(`Session with ID ${id} not found in event ${eventId}`);
    }

    return session;
  }

  async create(eventId: string, createSessionDto: CreateSessionDto) {
    const { startAt, endAt, ...rest } = createSessionDto;
    
    return this.prisma.session.create({
      data: {
        ...rest,
        eventId,
        startAt: new Date(startAt),
        endAt: new Date(endAt),
      },
    });
  }

  async update(id: string, eventId: string, updateSessionDto: UpdateSessionDto) {
    const { startAt, endAt, ...rest } = updateSessionDto;
    
    const updateData: any = { ...rest };
    
    if (startAt) {
      updateData.startAt = new Date(startAt);
    }
    
    if (endAt) {
      updateData.endAt = new Date(endAt);
    }

    const session = await this.prisma.session.updateMany({
      where: {
        id,
        eventId,
      },
      data: updateData,
    });

    if (session.count === 0) {
      throw new NotFoundException(`Session with ID ${id} not found in event ${eventId}`);
    }

    return this.findOneByIdAndEventId(id, eventId);
  }

  async remove(id: string, eventId: string) {
    const session = await this.prisma.session.deleteMany({
      where: {
        id,
        eventId,
      },
    });

    if (session.count === 0) {
      throw new NotFoundException(`Session with ID ${id} not found in event ${eventId}`);
    }

    return { message: 'Session deleted successfully' };
  }
}



