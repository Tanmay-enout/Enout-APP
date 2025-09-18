import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma.service';
import { 
  CreateRoomDto, 
  UpdateRoomDto,
  RoomAssignmentDto, 
  BulkAssignDto,
  PaginationQueryDto,
  RoomWithAssignmentsDto,
  UnassignedAttendeeDto
} from './dto/room.dto';

@Injectable()
export class AdminRoomingService {
  constructor(private prisma: PrismaService) {}

  /**
   * List rooms for an event with assignment counts
   */
  async listRoomsForEvent(eventId: string, pagination: PaginationQueryDto = { page: 1, limit: 10 }) {
    const { page = 1, limit = 10, search } = pagination;
    const skip = (page - 1) * limit;

    // Verify event exists
    const event = await this.prisma.event.findUnique({
      where: { id: eventId },
    });

    if (!event) {
      throw new NotFoundException(`Event with ID "${eventId}" not found`);
    }

    const whereClause = {
      eventId,
      ...(search && {
        OR: [
          { name: { contains: search, mode: 'insensitive' as const } },
          { building: { contains: search, mode: 'insensitive' as const } },
          { floor: { contains: search, mode: 'insensitive' as const } },
        ],
      }),
    };

    const [rooms, total] = await Promise.all([
      this.prisma.room.findMany({
        where: whereClause,
        include: {
          _count: {
            select: {
              roomAssignments: true,
            },
          },
        },
        orderBy: {
          name: 'asc',
        },
        skip,
        take: limit,
      }),
      this.prisma.room.count({ where: whereClause }),
    ]);

    const roomsWithCounts: RoomWithAssignmentsDto[] = rooms.map(room => ({
      id: room.id,
      eventId: room.eventId,
      name: room.name,
      capacity: room.capacity,
      building: room.building,
      floor: room.floor,
      notes: room.notes,
      assignedCount: room._count.roomAssignments,
      availableCapacity: room.capacity - room._count.roomAssignments,
      createdAt: room.createdAt.toISOString(),
      updatedAt: room.updatedAt.toISOString(),
    }));

    return {
      rooms: roomsWithCounts,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Create a new room
   */
  async createRoom(roomData: CreateRoomDto) {
    // Verify event exists
    const event = await this.prisma.event.findUnique({
      where: { id: roomData.eventId },
    });

    if (!event) {
      throw new NotFoundException(`Event with ID "${roomData.eventId}" not found`);
    }

    const room = await this.prisma.room.create({
      data: roomData,
    });

    return {
      message: 'Room created successfully',
      room: {
        id: room.id,
        eventId: room.eventId,
        name: room.name,
        capacity: room.capacity,
        building: room.building,
        floor: room.floor,
        notes: room.notes,
        createdAt: room.createdAt.toISOString(),
        updatedAt: room.updatedAt.toISOString(),
      },
    };
  }

  /**
   * Update a room (with capacity validation)
   */
  async updateRoom(roomId: string, updateData: UpdateRoomDto) {
    const room = await this.prisma.room.findUnique({
      where: { id: roomId },
      include: {
        _count: {
          select: {
            roomAssignments: true,
          },
        },
      },
    });

    if (!room) {
      throw new NotFoundException(`Room with ID "${roomId}" not found`);
    }

    // Validate capacity if being updated
    if (updateData.capacity !== undefined && updateData.capacity < room._count.roomAssignments) {
      throw new BadRequestException(
        `Cannot reduce room capacity below current assignments (${room._count.roomAssignments})`
      );
    }

    const updatedRoom = await this.prisma.room.update({
      where: { id: roomId },
      data: updateData,
    });

    return {
      message: 'Room updated successfully',
      room: {
        id: updatedRoom.id,
        eventId: updatedRoom.eventId,
        name: updatedRoom.name,
        capacity: updatedRoom.capacity,
        building: updatedRoom.building,
        floor: updatedRoom.floor,
        notes: updatedRoom.notes,
        createdAt: updatedRoom.createdAt.toISOString(),
        updatedAt: updatedRoom.updatedAt.toISOString(),
      },
    };
  }

  /**
   * Delete a room (only if empty)
   */
  async deleteRoom(roomId: string) {
    const room = await this.prisma.room.findUnique({
      where: { id: roomId },
      include: {
        _count: {
          select: {
            roomAssignments: true,
          },
        },
      },
    });

    if (!room) {
      throw new NotFoundException(`Room with ID "${roomId}" not found`);
    }

    if (room._count.roomAssignments > 0) {
      throw new BadRequestException(
        `Cannot delete room "${room.name}" - it has ${room._count.roomAssignments} assigned attendees`
      );
    }

    await this.prisma.room.delete({
      where: { id: roomId },
    });

    return {
      message: `Room "${room.name}" deleted successfully`,
    };
  }

  /**
   * List unassigned attendees for an event
   */
  async listUnassignedAttendees(eventId: string, pagination: PaginationQueryDto = { page: 1, limit: 10 }) {
    const { page = 1, limit = 10, search } = pagination;
    const skip = (page - 1) * limit;

    // Verify event exists
    const event = await this.prisma.event.findUnique({
      where: { id: eventId },
    });

    if (!event) {
      throw new NotFoundException(`Event with ID "${eventId}" not found`);
    }

    const whereClause = {
      eventId,
      roomAssignments: {
        none: {}, // No room assignments
      },
      ...(search && {
        OR: [
          { firstName: { contains: search, mode: 'insensitive' as const } },
          { lastName: { contains: search, mode: 'insensitive' as const } },
          { inviteEmail: { contains: search, mode: 'insensitive' as const } },
          { company: { contains: search, mode: 'insensitive' as const } },
        ],
      }),
    };

    const [attendees, total] = await Promise.all([
      this.prisma.eventAttendee.findMany({
        where: whereClause,
        select: {
          id: true,
          firstName: true,
          lastName: true,
          inviteEmail: true,
          company: true,
          status: true,
        },
        orderBy: {
          firstName: 'asc',
        },
        skip,
        take: limit,
      }),
      this.prisma.eventAttendee.count({ where: whereClause }),
    ]);

    const unassignedAttendees: UnassignedAttendeeDto[] = attendees.map(attendee => ({
      id: attendee.id,
      firstName: attendee.firstName,
      lastName: attendee.lastName,
      email: attendee.inviteEmail,
      company: attendee.company,
      status: attendee.status,
    }));

    return {
      attendees: unassignedAttendees,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Assign attendee(s) to a room (transactional)
   */
  async assignAttendeesToRoom(assignment: BulkAssignDto) {
    const { roomId, attendeeIds } = assignment;

    return await this.prisma.$transaction(async (tx) => {
      // Check if room exists and get current assignments
      const room = await tx.room.findUnique({
        where: { id: roomId },
        include: {
          _count: {
            select: {
              roomAssignments: true,
            },
          },
        },
      });

      if (!room) {
        throw new NotFoundException(`Room with ID "${roomId}" not found`);
      }

      // Check if all attendees exist and are not already assigned
      const attendees = await tx.eventAttendee.findMany({
        where: {
          id: { in: attendeeIds },
        },
        include: {
          roomAssignments: {
            include: {
              room: {
                select: {
                  name: true,
                },
              },
            },
          },
        },
      });

      if (attendees.length !== attendeeIds.length) {
        const foundIds = attendees.map(a => a.id);
        const missingIds = attendeeIds.filter(id => !foundIds.includes(id));
        throw new NotFoundException(`Attendees not found: ${missingIds.join(', ')}`);
      }

      // Check for existing assignments
      const alreadyAssigned = attendees.filter(a => a.roomAssignments.length > 0);
      if (alreadyAssigned.length > 0) {
        const names = alreadyAssigned.map(a => 
          `${a.firstName || 'Unknown'} (${a.roomAssignments[0].room.name})`
        );
        throw new BadRequestException(`Already assigned to rooms: ${names.join(', ')}`);
      }

      // Check room capacity
      const currentAssignments = room._count.roomAssignments;
      const newAssignments = attendeeIds.length;
      if (currentAssignments + newAssignments > room.capacity) {
        throw new BadRequestException(
          `Room "${room.name}" would exceed capacity. Current: ${currentAssignments}/${room.capacity}, trying to add: ${newAssignments}`
        );
      }

      // Create assignments
      const assignments = await Promise.all(
        attendeeIds.map(attendeeId =>
          tx.roomAssignment.create({
            data: {
              roomId,
              attendeeId,
            },
            include: {
              attendee: {
                select: {
                  firstName: true,
                  lastName: true,
                  inviteEmail: true,
                },
              },
            },
          })
        )
      );

      return {
        message: `Successfully assigned ${assignments.length} attendees to room "${room.name}"`,
        assignments: assignments.map(assignment => ({
          id: assignment.id,
          attendeeName: `${assignment.attendee.firstName || ''} ${assignment.attendee.lastName || ''}`.trim(),
          attendeeEmail: assignment.attendee.inviteEmail,
          assignedAt: assignment.assignedAt.toISOString(),
        })),
        room: {
          id: room.id,
          name: room.name,
          capacity: room.capacity,
          currentAssignments: currentAssignments + newAssignments,
          availableCapacity: room.capacity - (currentAssignments + newAssignments),
        },
      };
    });
  }

  /**
   * Unassign attendee(s) from their current room
   */
  async unassignAttendees(attendeeIds: string[]) {
    return await this.prisma.$transaction(async (tx) => {
      // Find existing assignments
      const assignments = await tx.roomAssignment.findMany({
        where: {
          attendeeId: { in: attendeeIds },
        },
        include: {
          room: {
            select: {
              name: true,
            },
          },
          attendee: {
            select: {
              firstName: true,
              lastName: true,
              inviteEmail: true,
            },
          },
        },
      });

      if (assignments.length === 0) {
        throw new NotFoundException('No room assignments found for the provided attendees');
      }

      // Delete assignments
      await tx.roomAssignment.deleteMany({
        where: {
          attendeeId: { in: attendeeIds },
        },
      });

      return {
        message: `Successfully unassigned ${assignments.length} attendees`,
        unassignments: assignments.map(assignment => ({
          roomName: assignment.room.name,
          attendeeName: `${assignment.attendee.firstName || ''} ${assignment.attendee.lastName || ''}`.trim(),
          attendeeEmail: assignment.attendee.inviteEmail,
        })),
      };
    });
  }

  /**
   * Get room detail with assigned attendees (paginated)
   */
  async getRoomDetail(roomId: string, pagination: PaginationQueryDto = { page: 1, limit: 10 }) {
    const { page = 1, limit = 10, search } = pagination;
    const skip = (page - 1) * limit;

    const room = await this.prisma.room.findUnique({
      where: { id: roomId },
      include: {
        event: {
          select: {
            name: true,
          },
        },
        _count: {
          select: {
            roomAssignments: true,
          },
        },
      },
    });

    if (!room) {
      throw new NotFoundException(`Room with ID "${roomId}" not found`);
    }

    // Get room assignments separately with pagination and search
    const roomAssignments = await this.prisma.roomAssignment.findMany({
      where: {
        roomId,
        ...(search && {
          attendee: {
            OR: [
              { firstName: { contains: search } },
              { lastName: { contains: search } },
              { inviteEmail: { contains: search } },
              { company: { contains: search } },
            ],
          },
        }),
      },
      include: {
        attendee: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            inviteEmail: true,
            company: true,
            status: true,
          },
        },
      },
      orderBy: { assignedAt: 'asc' },
      skip,
      take: limit,
    });

    const assignedGuests = roomAssignments.map(assignment => ({
      id: assignment.attendee.id,
      firstName: assignment.attendee.firstName,
      lastName: assignment.attendee.lastName,
      email: assignment.attendee.inviteEmail,
      company: assignment.attendee.company,
      status: assignment.attendee.status,
      assignedAt: assignment.assignedAt.toISOString(),
    }));

    return {
      room: {
        id: room.id,
        eventId: room.eventId,
        eventName: room.event.name,
        name: room.name,
        capacity: room.capacity,
        building: room.building,
        floor: room.floor,
        notes: room.notes,
        assignedCount: room._count.roomAssignments,
        availableCapacity: room.capacity - room._count.roomAssignments,
        createdAt: room.createdAt.toISOString(),
        updatedAt: room.updatedAt.toISOString(),
      },
      assignedGuests,
      pagination: {
        page,
        limit,
        total: room._count.roomAssignments,
        totalPages: Math.ceil(room._count.roomAssignments / limit),
      },
    };
  }

  // Legacy methods for backward compatibility
  async listRoomsWithAssignments() {
    const rooms = await this.prisma.room.findMany({
      include: {
        roomAssignments: {
          include: {
            attendee: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                inviteEmail: true,
              },
            },
          },
        },
      },
      orderBy: {
        name: 'asc',
      },
    });

    return rooms.map(room => ({
      id: room.id,
      eventId: room.eventId,
      name: room.name,
      capacity: room.capacity,
      building: room.building,
      floor: room.floor,
      notes: room.notes,
      assignedCount: room.roomAssignments.length,
      availableCapacity: room.capacity - room.roomAssignments.length,
      assignedGuests: room.roomAssignments.map(assignment => ({
        id: assignment.attendee.id,
        firstName: assignment.attendee.firstName,
        lastName: assignment.attendee.lastName,
        email: assignment.attendee.inviteEmail,
        assignedAt: assignment.assignedAt.toISOString(),
      })),
    }));
  }

  async createRooms(rooms: CreateRoomDto[]) {
    const results = [];

    for (const roomData of rooms) {
      try {
        const result = await this.createRoom(roomData);
        results.push({ action: 'created', roomId: result.room.id, name: result.room.name });
      } catch (error) {
        results.push({ 
          action: 'failed', 
          name: roomData.name, 
          error: error.message 
        });
      }
    }

    return {
      message: `Processed ${rooms.length} rooms`,
      results,
      summary: {
        total: rooms.length,
        created: results.filter(r => r.action === 'created').length,
        failed: results.filter(r => r.action === 'failed').length,
      },
    };
  }

  async assignAttendeeToRoom(assignment: RoomAssignmentDto) {
    const { roomId, attendeeId } = assignment;

    // Check if room exists
    const room = await this.prisma.room.findUnique({
      where: { id: roomId },
      include: {
        roomAssignments: true,
      },
    });

    if (!room) {
      throw new NotFoundException(`Room with ID "${roomId}" not found`);
    }

    // Check if attendee exists
    const attendee = await this.prisma.eventAttendee.findUnique({
      where: { id: attendeeId },
    });

    if (!attendee) {
      throw new NotFoundException(`Attendee with ID "${attendeeId}" not found`);
    }

    // Check if attendee is already assigned to this room
    const existingAssignment = await this.prisma.roomAssignment.findFirst({
      where: {
        roomId,
        attendeeId,
      },
    });

    if (existingAssignment) {
      throw new BadRequestException('Attendee is already assigned to this room');
    }

    // Check if attendee is assigned to another room
    const otherRoomAssignment = await this.prisma.roomAssignment.findFirst({
      where: {
        attendeeId,
      },
      include: {
        room: {
          select: {
            name: true,
          },
        },
      },
    });

    if (otherRoomAssignment) {
      throw new BadRequestException(
        `Attendee is already assigned to room: ${otherRoomAssignment.room.name}`
      );
    }

    // Check room capacity
    if (room.roomAssignments.length >= room.capacity) {
      throw new BadRequestException(
        `Room "${room.name}" is at full capacity (${room.capacity} guests)`
      );
    }

    // Create the assignment
    const roomAssignment = await this.prisma.roomAssignment.create({
      data: {
        roomId,
        attendeeId,
      },
      include: {
        room: {
          select: {
            name: true,
          },
        },
        attendee: {
          select: {
            firstName: true,
            lastName: true,
            inviteEmail: true,
          },
        },
      },
    });

    return {
      message: `Attendee assigned to room successfully`,
      assignment: {
        id: roomAssignment.id,
        roomName: roomAssignment.room.name,
        attendeeName: `${roomAssignment.attendee.firstName || ''} ${roomAssignment.attendee.lastName || ''}`.trim(),
        attendeeEmail: roomAssignment.attendee.inviteEmail,
        assignedAt: roomAssignment.assignedAt.toISOString(),
      },
    };
  }

  async unassignAttendeeFromRoom(attendeeId: string) {
    const result = await this.unassignAttendees([attendeeId]);
    return {
      message: result.message,
      unassignment: result.unassignments[0],
    };
  }
}
