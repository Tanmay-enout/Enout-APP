import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma.service';
import { CreateEventDto } from './dto/create-event.dto';
import { UpdateEventDto } from './dto/update-event.dto';

@Injectable()
export class AdminScheduleService {
  constructor(private prisma: PrismaService) {}

  async createEvent(createEventDto: CreateEventDto) {
    const { startDate, endDate, timezone = 'UTC', ...rest } = createEventDto;

    return this.prisma.event.create({
      data: {
        ...rest,
        startDate: new Date(startDate),
        endDate: new Date(endDate),
        timezone,
      },
      include: {
        attendees: true,
      },
    });
  }

  async updateEvent(id: string, updateEventDto: UpdateEventDto) {
    const event = await this.prisma.event.findUnique({
      where: { id },
    });

    if (!event) {
      throw new NotFoundException(`Event with ID "${id}" not found`);
    }

    const updateData: any = { ...updateEventDto };
    
    if (updateEventDto.startDate) {
      updateData.startDate = new Date(updateEventDto.startDate);
    }
    
    if (updateEventDto.endDate) {
      updateData.endDate = new Date(updateEventDto.endDate);
    }

    return this.prisma.event.update({
      where: { id },
      data: updateData,
      include: {
        attendees: true,
      },
    });
  }

  async deleteEvent(id: string) {
    const event = await this.prisma.event.findUnique({
      where: { id },
    });

    if (!event) {
      throw new NotFoundException(`Event with ID "${id}" not found`);
    }

    await this.prisma.event.delete({
      where: { id },
    });

    return { message: `Event "${event.name}" deleted successfully` };
  }

  async listEvents() {
    return this.prisma.event.findMany({
      include: {
        attendees: {
          select: {
            id: true,
            inviteEmail: true,
            firstName: true,
            status: true,
          },
        },
      },
      orderBy: {
        startDate: 'asc',
      },
    });
  }
}
