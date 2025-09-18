import { describe, it, expect, beforeEach, vi } from 'vitest';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { AdminRoomingService } from './admin-rooming.service';
import { PrismaService } from '../../prisma.service';
import { CreateRoomDto, UpdateRoomDto, BulkAssignDto } from './dto/room.dto';

describe('AdminRoomingService', () => {
  let service: AdminRoomingService;
  let prismaService: PrismaService;

  beforeEach(() => {
    prismaService = {
      room: {
        findUnique: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
        delete: vi.fn(),
        findMany: vi.fn(),
        count: vi.fn(),
      },
      event: {
        findUnique: vi.fn(),
      },
      eventAttendee: {
        findUnique: vi.fn(),
        findMany: vi.fn(),
        count: vi.fn(),
      },
      roomAssignment: {
        findFirst: vi.fn(),
        findMany: vi.fn(),
        create: vi.fn(),
        delete: vi.fn(),
        deleteMany: vi.fn(),
      },
      $transaction: vi.fn(),
    } as any;

    service = new AdminRoomingService(prismaService);
  });

  describe('createRoom', () => {
    const createRoomDto: CreateRoomDto = {
      eventId: 'event-1',
      name: 'Room 101',
      capacity: 2,
      building: 'Main Building',
      floor: '1st Floor',
      notes: 'Test room',
    };

    it('should create a room successfully', async () => {
      const mockEvent = { id: 'event-1', name: 'Test Event' };
      const mockRoom = {
        id: 'room-1',
        ...createRoomDto,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      (prismaService.event.findUnique as any).mockResolvedValue(mockEvent);
      (prismaService.room.create as any).mockResolvedValue(mockRoom);

      const result = await service.createRoom(createRoomDto);

      expect(prismaService.event.findUnique).toHaveBeenCalledWith({
        where: { id: 'event-1' },
      });
      expect(prismaService.room.create).toHaveBeenCalledWith({
        data: createRoomDto,
      });
      expect(result.message).toBe('Room created successfully');
      expect(result.room.id).toBe('room-1');
    });

    it('should throw NotFoundException when event does not exist', async () => {
      (prismaService.event.findUnique as any).mockResolvedValue(null);

      await expect(service.createRoom(createRoomDto)).rejects.toThrow(
        NotFoundException
      );
      expect(prismaService.room.create).not.toHaveBeenCalled();
    });
  });

  describe('assignAttendeeToRoom (legacy)', () => {
    const mockRoom = {
      id: 'room_001',
      name: 'Executive Suite',
      capacity: 2,
      roomAssignments: [],
    };

    const mockAttendee = {
      id: 'attendee_001',
      inviteEmail: 'test@example.com',
      firstName: 'John',
    };

    it('should successfully assign attendee to room with available capacity', async () => {
      const assignment = { roomId: 'room_001', attendeeId: 'attendee_001' };

      // Mock room with available capacity
      (prismaService.room.findUnique as any).mockResolvedValue({
        ...mockRoom,
        roomAssignments: [{ id: 'existing_assignment' }], // 1 existing assignment, max 2
      });

      (prismaService.eventAttendee.findUnique as any).mockResolvedValue(mockAttendee);
      
      // No existing assignment for this attendee
      (prismaService.roomAssignment.findFirst as any)
        .mockResolvedValueOnce(null) // No assignment to same room
        .mockResolvedValueOnce(null); // No assignment to other rooms

      const mockCreatedAssignment = {
        id: 'assignment_001',
        roomId: 'room_001',
        attendeeId: 'attendee_001',
        assignedAt: new Date(),
        createdAt: new Date(),
        room: { name: 'Executive Suite' },
        attendee: { firstName: 'John', lastName: 'Doe', inviteEmail: 'test@example.com' },
      };

      (prismaService.roomAssignment.create as any).mockResolvedValue(mockCreatedAssignment);

      const result = await service.assignAttendeeToRoom(assignment);

      expect(result).toEqual({
        message: 'Attendee assigned to room successfully',
        assignment: {
          id: 'assignment_001',
          roomName: 'Executive Suite',
          attendeeName: 'John Doe',
          attendeeEmail: 'test@example.com',
          assignedAt: mockCreatedAssignment.assignedAt.toISOString(),
        },
      });

      expect(prismaService.roomAssignment.create).toHaveBeenCalledWith({
        data: assignment,
        include: {
          room: { select: { name: true } },
          attendee: { select: { firstName: true, lastName: true, inviteEmail: true } },
        },
      });
    });

    it('should throw NotFoundException when room does not exist', async () => {
      const assignment = { roomId: 'nonexistent_room', attendeeId: 'attendee_001' };

      (prismaService.room.findUnique as any).mockResolvedValue(null);

      await expect(service.assignAttendeeToRoom(assignment)).rejects.toThrow(
        new NotFoundException('Room with ID "nonexistent_room" not found')
      );
    });

    it('should throw NotFoundException when attendee does not exist', async () => {
      const assignment = { roomId: 'room_001', attendeeId: 'nonexistent_attendee' };

      (prismaService.room.findUnique as any).mockResolvedValue(mockRoom);
      (prismaService.eventAttendee.findUnique as any).mockResolvedValue(null);

      await expect(service.assignAttendeeToRoom(assignment)).rejects.toThrow(
        new NotFoundException('Attendee with ID "nonexistent_attendee" not found')
      );
    });

    it('should throw BadRequestException when room is at full capacity', async () => {
      const assignment = { roomId: 'room_001', attendeeId: 'attendee_001' };

      // Mock room at full capacity (2 assignments, max 2)
      (prismaService.room.findUnique as any).mockResolvedValue({
        ...mockRoom,
        roomAssignments: [
          { id: 'assignment_001' },
          { id: 'assignment_002' },
        ], // 2 assignments = full capacity
      });

      (prismaService.eventAttendee.findUnique as any).mockResolvedValue(mockAttendee);
      (prismaService.roomAssignment.findFirst as any).mockResolvedValue(null);

      await expect(service.assignAttendeeToRoom(assignment)).rejects.toThrow(
        new BadRequestException('Room "Executive Suite" is at full capacity (2 guests)')
      );
    });

    it('should throw BadRequestException when attendee is already assigned to the same room', async () => {
      const assignment = { roomId: 'room_001', attendeeId: 'attendee_001' };

      (prismaService.room.findUnique as any).mockResolvedValue(mockRoom);
      (prismaService.eventAttendee.findUnique as any).mockResolvedValue(mockAttendee);

      // Mock existing assignment to same room
      (prismaService.roomAssignment.findFirst as any).mockResolvedValue({
        id: 'existing_assignment',
        roomId: 'room_001',
        attendeeId: 'attendee_001',
      });

      await expect(service.assignAttendeeToRoom(assignment)).rejects.toThrow(
        new BadRequestException('Attendee is already assigned to this room')
      );
    });

    it('should throw BadRequestException when attendee is already assigned to another room', async () => {
      const assignment = { roomId: 'room_001', attendeeId: 'attendee_001' };

      (prismaService.room.findUnique as any).mockResolvedValue(mockRoom);
      (prismaService.eventAttendee.findUnique as any).mockResolvedValue(mockAttendee);

      (prismaService.roomAssignment.findFirst as any)
        .mockResolvedValueOnce(null) // No assignment to same room
        .mockResolvedValueOnce({     // Assignment to different room
          id: 'other_assignment',
          roomId: 'room_002',
          attendeeId: 'attendee_001',
          room: { name: 'Different Room' },
        });

      await expect(service.assignAttendeeToRoom(assignment)).rejects.toThrow(
        new BadRequestException('Attendee is already assigned to room: Different Room')
      );
    });

    it('should handle room with zero capacity', async () => {
      const assignment = { roomId: 'room_001', attendeeId: 'attendee_001' };

      const zeroCapacityRoom = {
        ...mockRoom,
        capacity: 0,
        roomAssignments: [],
      };

      (prismaService.room.findUnique as any).mockResolvedValue(zeroCapacityRoom);
      (prismaService.eventAttendee.findUnique as any).mockResolvedValue(mockAttendee);
      (prismaService.roomAssignment.findFirst as any).mockResolvedValue(null);

      await expect(service.assignAttendeeToRoom(assignment)).rejects.toThrow(
        new BadRequestException('Room "Executive Suite" is at full capacity (0 guests)')
      );
    });

    it('should handle single capacity room with one assignment', async () => {
      const assignment = { roomId: 'room_001', attendeeId: 'attendee_001' };

      const singleCapacityRoom = {
        ...mockRoom,
        capacity: 1,
        roomAssignments: [{ id: 'existing_assignment' }],
      };

      (prismaService.room.findUnique as any).mockResolvedValue(singleCapacityRoom);
      (prismaService.eventAttendee.findUnique as any).mockResolvedValue(mockAttendee);
      (prismaService.roomAssignment.findFirst as any).mockResolvedValue(null);

      await expect(service.assignAttendeeToRoom(assignment)).rejects.toThrow(
        new BadRequestException('Room "Executive Suite" is at full capacity (1 guests)')
      );
    });
  });
});
