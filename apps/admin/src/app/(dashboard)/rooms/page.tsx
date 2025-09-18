'use client';

import { useState, useEffect, useMemo } from 'react';
import { useSearchParams, useRouter, usePathname } from 'next/navigation';
import { 
  Search, 
  Plus, 
  Edit, 
  Trash2,
  X,
  Users,
  Building,
  MapPin,
  ChevronLeft,
  ChevronRight,
  MoreHorizontal
} from 'lucide-react';
import clsx from 'clsx';
import Button from '../../../lib/ui/Button';
import Modal from '../../../lib/ui/Modal';
import Input from '../../../lib/ui/Input';
import Badge from '../../../lib/ui/Badge';
import Select from '../../../lib/ui/Select';
import Spinner from '../../../lib/ui/Spinner';
import { 
  Event, 
  RoomWithAssignments, 
  UnassignedAttendee, 
  CreateRoomData, 
  UpdateRoomData,
  PaginationQuery 
} from '../../../lib/types';
import { api } from '../../../lib/api';
import { toast } from 'react-hot-toast';

export default function RoomsPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  
  // State
  const [events, setEvents] = useState<Event[]>([]);
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [rooms, setRooms] = useState<RoomWithAssignments[]>([]);
  const [unassignedAttendees, setUnassignedAttendees] = useState<UnassignedAttendee[]>([]);
  const [loading, setLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  
  // Selected room and its details
  const [selectedRoom, setSelectedRoom] = useState<RoomWithAssignments | null>(null);
  const [roomDetail, setRoomDetail] = useState<any>(null);
  const [roomDetailLoading, setRoomDetailLoading] = useState(false);
  
  // Modal states
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingRoom, setEditingRoom] = useState<RoomWithAssignments | null>(null);
  
  // Pagination and search
  const [roomsPagination, setRoomsPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 0 });
  const [attendeesPagination, setAttendeesPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 0 });
  const [roomsSearch, setRoomsSearch] = useState('');
  const [attendeesSearch, setAttendeesSearch] = useState('');
  const [roomDetailSearch, setRoomDetailSearch] = useState('');
  
  // Multi-select for assignments
  const [selectedAttendees, setSelectedAttendees] = useState<Set<string>>(new Set());

  useEffect(() => {
    loadEvents();
  }, []);

  useEffect(() => {
    const eventId = searchParams.get('eventId');
    if (eventId && events.length > 0) {
      const event = events.find(e => e.id === eventId);
      if (event) {
        setSelectedEvent(event);
        loadRoomingData(event.id);
      }
    }
  }, [searchParams, events]);

  const loadEvents = async () => {
    try {
      setLoading(true);
      const eventsData = await api.events.list();
      setEvents(eventsData);
      
      // Auto-select first event if none selected
      if (eventsData.length > 0 && !searchParams.get('eventId')) {
        const firstEvent = eventsData[0];
        setSelectedEvent(firstEvent);
        router.push(`/rooms?eventId=${firstEvent.id}`);
      }
    } catch (error) {
      toast.error('Failed to load events');
      console.error('Failed to load events:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadRoomingData = async (eventId: string) => {
    try {
      setLoading(true);
      const [roomsResponse, attendeesResponse] = await Promise.all([
        api.rooming.listRoomsForEvent(eventId, { page: roomsPagination.page, limit: roomsPagination.limit, search: roomsSearch }),
        api.rooming.listUnassignedAttendees(eventId, { page: attendeesPagination.page, limit: attendeesPagination.limit, search: attendeesSearch })
      ]);
      
      setRooms(roomsResponse.rooms);
      setRoomsPagination(roomsResponse.pagination);
      setUnassignedAttendees(attendeesResponse.attendees);
      setAttendeesPagination(attendeesResponse.pagination);
    } catch (error) {
      toast.error('Failed to load rooming data');
      console.error('Failed to load rooming data:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadRoomDetail = async (roomId: string) => {
    try {
      setRoomDetailLoading(true);
      const response = await api.rooming.getRoomDetail(roomId, { 
        page: 1, 
        limit: 10, 
        search: roomDetailSearch 
      });
      setRoomDetail(response);
    } catch (error) {
      toast.error('Failed to load room details');
      console.error('Failed to load room details:', error);
    } finally {
      setRoomDetailLoading(false);
    }
  };

  const handleEventSelect = (event: Event) => {
    setSelectedEvent(event);
    setSidebarOpen(false);
    router.push(`/rooms?eventId=${event.id}`);
  };

  const handleRoomSelect = (room: RoomWithAssignments) => {
    setSelectedRoom(room);
    loadRoomDetail(room.id);
  };

  const handleCreateRoom = async (roomData: CreateRoomData) => {
    if (!selectedEvent) return;
    
    try {
      await api.rooming.createRoom(selectedEvent.id, roomData);
      toast.success('Room created successfully');
      setShowCreateModal(false);
      loadRoomingData(selectedEvent.id);
    } catch (error) {
      toast.error('Failed to create room');
      console.error('Failed to create room:', error);
    }
  };

  const handleUpdateRoom = async (roomData: UpdateRoomData) => {
    if (!editingRoom) return;
    
    try {
      await api.rooming.updateRoom(editingRoom.id, roomData);
      toast.success('Room updated successfully');
      setShowEditModal(false);
      setEditingRoom(null);
      if (selectedEvent) {
        loadRoomingData(selectedEvent.id);
      }
      if (selectedRoom?.id === editingRoom.id) {
        loadRoomDetail(editingRoom.id);
      }
    } catch (error) {
      toast.error('Failed to update room');
      console.error('Failed to update room:', error);
    }
  };

  const handleDeleteRoom = async (room: RoomWithAssignments) => {
    if (room.assignedCount > 0) {
      toast.error('Cannot delete room with assigned attendees');
      return;
    }
    
    if (!confirm(`Are you sure you want to delete "${room.name}"?`)) {
      return;
    }
    
    try {
      await api.rooming.deleteRoom(room.id);
      toast.success('Room deleted successfully');
      if (selectedEvent) {
        loadRoomingData(selectedEvent.id);
      }
      if (selectedRoom?.id === room.id) {
        setSelectedRoom(null);
        setRoomDetail(null);
      }
    } catch (error) {
      toast.error('Failed to delete room');
      console.error('Failed to delete room:', error);
    }
  };

  const handleAssignAttendees = async () => {
    if (!selectedRoom || selectedAttendees.size === 0) {
      toast.error('Please select attendees to assign');
      return;
    }

    // Optimistic update
    const previousRooms = [...rooms];
    const previousRoomDetail = roomDetail;
    const previousUnassignedAttendees = [...unassignedAttendees];
    const selectedAttendeeIds = Array.from(selectedAttendees);

    // Update rooms list optimistically
    const updatedRooms = rooms.map(room => 
      room.id === selectedRoom.id 
        ? { 
            ...room, 
            assignedCount: room.assignedCount + selectedAttendees.size,
            availableCapacity: room.availableCapacity - selectedAttendees.size
          }
        : room
    );
    setRooms(updatedRooms);

    // Update unassigned attendees list optimistically
    const updatedUnassignedAttendees = unassignedAttendees.filter(
      attendee => !selectedAttendees.has(attendee.id)
    );
    setUnassignedAttendees(updatedUnassignedAttendees);

    // Update selected room optimistically
    const updatedSelectedRoom = {
      ...selectedRoom,
      assignedCount: selectedRoom.assignedCount + selectedAttendees.size,
      availableCapacity: selectedRoom.availableCapacity - selectedAttendees.size
    };
    setSelectedRoom(updatedSelectedRoom);

    try {
      await api.rooming.assignAttendees(selectedRoom.id, selectedAttendeeIds);
      toast.success(`Assigned ${selectedAttendees.size} attendees to ${selectedRoom.name}`);
      setSelectedAttendees(new Set());
      
      // Refresh data to get accurate state
      if (selectedEvent) {
        loadRoomingData(selectedEvent.id);
      }
      if (selectedRoom) {
        loadRoomDetail(selectedRoom.id);
      }
    } catch (error) {
      // Rollback optimistic updates
      setRooms(previousRooms);
      setUnassignedAttendees(previousUnassignedAttendees);
      setSelectedRoom(selectedRoom); // Reset to original selected room
      setRoomDetail(previousRoomDetail);
      
      toast.error('Failed to assign attendees');
      console.error('Failed to assign attendees:', error);
    }
  };

  const handleUnassignAttendee = async (attendeeId: string) => {
    if (!selectedRoom) return;

    // Optimistic update
    const previousRooms = [...rooms];
    const previousRoomDetail = roomDetail;
    const previousUnassignedAttendees = [...unassignedAttendees];

    // Update rooms list optimistically
    const updatedRooms = rooms.map(room => 
      room.id === selectedRoom.id 
        ? { 
            ...room, 
            assignedCount: room.assignedCount - 1,
            availableCapacity: room.availableCapacity + 1
          }
        : room
    );
    setRooms(updatedRooms);

    // Update selected room optimistically
    const updatedSelectedRoom = {
      ...selectedRoom,
      assignedCount: selectedRoom.assignedCount - 1,
      availableCapacity: selectedRoom.availableCapacity + 1
    };
    setSelectedRoom(updatedSelectedRoom);

    // Update room detail optimistically
    if (roomDetail?.assignedGuests) {
      const updatedRoomDetail = {
        ...roomDetail,
        assignedGuests: roomDetail.assignedGuests.filter((guest: any) => guest.id !== attendeeId)
      };
      setRoomDetail(updatedRoomDetail);
    }

    try {
      await api.rooming.unassignAttendee(attendeeId);
      toast.success('Attendee unassigned successfully');
      
      // Refresh data to get accurate state
      if (selectedEvent) {
        loadRoomingData(selectedEvent.id);
      }
      if (selectedRoom) {
        loadRoomDetail(selectedRoom.id);
      }
    } catch (error) {
      // Rollback optimistic updates
      setRooms(previousRooms);
      setUnassignedAttendees(previousUnassignedAttendees);
      setSelectedRoom(selectedRoom); // Reset to original selected room
      setRoomDetail(previousRoomDetail);
      
      toast.error('Failed to unassign attendee');
      console.error('Failed to unassign attendee:', error);
    }
  };

  const openEditModal = (room: RoomWithAssignments) => {
    setEditingRoom(room);
    setShowEditModal(true);
  };

  const getOccupancyBadge = (assigned: number, capacity: number) => {
    const percentage = Math.round((assigned / capacity) * 100);
    
    let variant: 'success' | 'warning' | 'danger' | 'default' = 'default';
    
    if (assigned === 0) {
      variant = 'success';
    } else if (assigned === capacity) {
      variant = 'danger';
    } else {
      variant = 'warning';
    }
    
    return (
      <Badge variant={variant}>
        {assigned}/{capacity} ({percentage}%)
      </Badge>
    );
  };

  // Navigation tabs
  const tabs = [
    { id: 'schedule', label: 'Schedule', href: '/', icon: '📅' },
    { id: 'guests', label: 'Guest List', href: '/guests', icon: '👥' },
    { id: 'broadcast', label: 'Broadcast Messages', href: '/broadcast', icon: '📢' },
    { id: 'rooms', label: 'Rooming Plan', href: '/rooms', icon: '🏨' },
  ];

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-2 text-gray-600">Loading rooming plan...</p>
        </div>
      </div>
    );
  }

  if (!selectedEvent) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600">Please select an event to view the rooming plan.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 z-40 bg-black bg-opacity-50 xl:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Responsive Layout */}
      <div className="xl:flex xl:min-h-screen">
        {/* Sidebar - Hidden on mobile, visible on xl+ */}
        <div className="hidden xl:flex xl:w-80 xl:flex-col xl:fixed xl:inset-y-0">
          <div className="flex-1 flex flex-col min-h-0 bg-white border-r border-gray-200">
            <div className="flex-1 flex flex-col pt-5 pb-4 overflow-y-auto">
              <div className="flex items-center flex-shrink-0 px-4">
                <h1 className="text-xl font-semibold text-gray-900">Events</h1>
              </div>
              <nav className="mt-5 flex-1 px-2 space-y-1">
                {events.map((event) => (
                  <button
                    key={event.id}
                    onClick={() => handleEventSelect(event)}
                    className={clsx(
                      'group flex items-center px-2 py-2 text-sm font-medium rounded-md w-full text-left',
                      selectedEvent?.id === event.id
                        ? 'bg-blue-100 text-blue-900'
                        : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                    )}
                  >
                    <span className="truncate">{event.name}</span>
                  </button>
                ))}
              </nav>
            </div>
          </div>
        </div>

        {/* Main content */}
        <div className="xl:pl-80 flex flex-col flex-1">
          {/* Event Header */}
          <div className="bg-white border-b border-gray-200">
            {/* Desktop/Tablet: Full header with tabs below */}
            <div className="hidden md:block">
              <div className="px-6 py-6">
                <h1 className="text-3xl font-bold text-gray-900">{selectedEvent.name}</h1>
                {selectedEvent.description && (
                  <p className="mt-2 text-gray-600">{selectedEvent.description}</p>
                )}
              </div>
              
              {/* Navigation Tabs */}
              <div className="px-6 pb-4">
                <nav className="flex space-x-2 overflow-x-auto">
                  {tabs.map((tab) => {
                    const isActive = tab.id === 'rooms';
                    return (
                      <button
                        key={tab.id}
                        onClick={() => {
                          const url = tab.id === 'schedule' 
                            ? `/?eventId=${selectedEvent.id}` 
                            : `${tab.href}?eventId=${selectedEvent.id}`;
                          router.push(url);
                        }}
                        className={clsx(
                          'flex items-center space-x-3 px-6 py-3 rounded-xl font-semibold text-base transition-all duration-200 whitespace-nowrap',
                          isActive
                            ? 'bg-orange-500 text-white shadow-lg shadow-orange-500/25'
                            : 'bg-gray-100 text-gray-700 hover:bg-gray-200 hover:text-gray-900'
                        )}
                      >
                        <span className="text-lg">{tab.icon}</span>
                        <span>{tab.label}</span>
                      </button>
                    );
                  })}
                </nav>
              </div>
            </div>

            {/* Mobile: Sticky top bar */}
            <div className="md:hidden">
              <div className="px-4 py-4">
                <div className="flex items-center justify-between">
                  <button
                    onClick={() => setSidebarOpen(true)}
                    className="p-2 rounded-md text-gray-400 hover:text-gray-500 hover:bg-gray-100"
                  >
                    <span className="sr-only">Open sidebar</span>
                    <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h7" />
                    </svg>
                  </button>
                  <h1 className="text-lg font-semibold text-gray-900 truncate">{selectedEvent.name}</h1>
                  <div className="w-10" />
                </div>
              </div>
            </div>
          </div>

          {/* Main Content - Left/Right Pane Layout */}
          <div className="flex-1 flex">
            {/* Left Pane - Rooms List */}
            <div className="flex-1 bg-white border-r border-gray-200">
              <div className="p-6">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-lg font-semibold text-gray-900">Rooms</h2>
                  <Button onClick={() => setShowCreateModal(true)} className="flex items-center space-x-2">
                    <Plus className="h-4 w-4" />
                    <span>Add Room</span>
                  </Button>
                </div>

                {/* Search */}
                <div className="mb-4">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <Input
                      placeholder="Search rooms..."
                      value={roomsSearch}
                      onChange={(e) => setRoomsSearch(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                </div>

                {/* Rooms Table */}
                <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
                  {rooms.length === 0 ? (
                    <div className="p-8 text-center text-gray-500">
                      <Building className="h-12 w-12 mx-auto text-gray-300 mb-4" />
                      <p className="text-lg font-medium">No rooms yet</p>
                      <p className="text-sm">Create your first room to get started.</p>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                          <tr>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Room</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Capacity</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Assigned</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Available</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Notes</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                          {rooms.map((room) => (
                            <tr 
                              key={room.id}
                              className={clsx(
                                'hover:bg-gray-50 cursor-pointer',
                                selectedRoom?.id === room.id && 'bg-blue-50'
                              )}
                              onClick={() => handleRoomSelect(room)}
                            >
                              <td className="px-6 py-4 whitespace-nowrap">
                                <div className="font-medium text-gray-900">{room.name}</div>
                                {room.building && (
                                  <div className="text-sm text-gray-500">{room.building}</div>
                                )}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                {room.capacity}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                {room.assignedCount}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                {room.availableCapacity}
                              </td>
                              <td className="px-6 py-4 text-sm text-gray-500 max-w-xs truncate">
                                {room.notes || '-'}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                                <div className="flex items-center space-x-2">
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      openEditModal(room);
                                    }}
                                    className="text-blue-600 hover:text-blue-900"
                                  >
                                    <Edit className="h-4 w-4" />
                                  </button>
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleDeleteRoom(room);
                                    }}
                                    className="text-red-600 hover:text-red-900"
                                    disabled={room.assignedCount > 0}
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                {/* Pagination */}
                {roomsPagination.totalPages > 1 && (
                  <div className="flex items-center justify-between mt-4">
                    <div className="text-sm text-gray-700">
                      Showing {((roomsPagination.page - 1) * roomsPagination.limit) + 1} to{' '}
                      {Math.min(roomsPagination.page * roomsPagination.limit, roomsPagination.total)} of{' '}
                      {roomsPagination.total} results
                    </div>
                    <div className="flex items-center space-x-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setRoomsPagination(prev => ({ ...prev, page: prev.page - 1 }))}
                        disabled={roomsPagination.page === 1}
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setRoomsPagination(prev => ({ ...prev, page: prev.page + 1 }))}
                        disabled={roomsPagination.page === roomsPagination.totalPages}
                      >
                        <ChevronRight className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Right Pane - Room Details */}
            <div className="w-1/2 bg-white">
              {selectedRoom ? (
                <div className="h-full flex flex-col">
                  {/* Room Header */}
                  <div className="p-6 border-b border-gray-200">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="text-lg font-semibold text-gray-900">{selectedRoom.name}</h3>
                        {selectedRoom.building && (
                          <p className="text-sm text-gray-500">{selectedRoom.building}</p>
                        )}
                      </div>
                      <div className="flex items-center space-x-2">
                        {getOccupancyBadge(selectedRoom.assignedCount, selectedRoom.capacity)}
                      </div>
                    </div>
                    {selectedRoom.notes && (
                      <p className="mt-2 text-sm text-gray-600">{selectedRoom.notes}</p>
                    )}
                  </div>

                  {/* Assigned Attendees */}
                  <div className="flex-1 p-6">
                    <div className="flex items-center justify-between mb-4">
                      <h4 className="text-md font-medium text-gray-900">Assigned Attendees</h4>
                      <span className="text-sm text-gray-500">
                        {roomDetail?.assignedGuests?.length || 0} assigned
                      </span>
                    </div>

                    {roomDetailLoading ? (
                      <div className="flex items-center justify-center py-8">
                        <Spinner size="md" />
                      </div>
                    ) : roomDetail?.assignedGuests?.length > 0 ? (
                      <div className="space-y-3">
                        {roomDetail.assignedGuests.map((attendee: any) => (
                          <div key={attendee.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                            <div>
                              <div className="font-medium text-gray-900">
                                {attendee.firstName} {attendee.lastName}
                              </div>
                              <div className="text-sm text-gray-500">{attendee.email}</div>
                              {attendee.company && (
                                <div className="text-xs text-gray-400">{attendee.company}</div>
                              )}
                            </div>
                            <button
                              onClick={() => handleUnassignAttendee(attendee.id)}
                              className="text-red-600 hover:text-red-900"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-8 text-gray-500">
                        <Users className="h-12 w-12 mx-auto text-gray-300 mb-4" />
                        <p className="text-lg font-medium">No assigned attendees</p>
                        <p className="text-sm">Select attendees from the list below to assign them to this room.</p>
                      </div>
                    )}
                  </div>

                  {/* Add Attendees Panel */}
                  <div className="border-t border-gray-200 p-6">
                    <h4 className="text-md font-medium text-gray-900 mb-4">Add Attendees</h4>
                    
                    {/* Search */}
                    <div className="mb-4">
                      <div className="relative">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                        <Input
                          placeholder="Search unassigned attendees..."
                          value={attendeesSearch}
                          onChange={(e) => setAttendeesSearch(e.target.value)}
                          className="pl-10"
                        />
                      </div>
                    </div>

                    {/* Unassigned Attendees List */}
                    <div className="max-h-64 overflow-y-auto border border-gray-200 rounded-lg mb-4">
                      {unassignedAttendees.length > 0 ? (
                        <div className="divide-y divide-gray-200">
                          {unassignedAttendees.map((attendee) => (
                            <label
                              key={attendee.id}
                              className="flex items-center space-x-3 p-3 hover:bg-gray-50 cursor-pointer"
                            >
                              <input
                                type="checkbox"
                                checked={selectedAttendees.has(attendee.id)}
                                onChange={(e) => {
                                  const newSelected = new Set(selectedAttendees);
                                  if (e.target.checked) {
                                    if (selectedAttendees.size >= selectedRoom.availableCapacity) {
                                      toast.error('Room is at capacity');
                                      return;
                                    }
                                    newSelected.add(attendee.id);
                                  } else {
                                    newSelected.delete(attendee.id);
                                  }
                                  setSelectedAttendees(newSelected);
                                }}
                                disabled={!selectedAttendees.has(attendee.id) && selectedAttendees.size >= selectedRoom.availableCapacity}
                                className="rounded border-gray-300 text-blue-600 focus:ring-blue-500 disabled:opacity-50"
                              />
                              <div className="flex-1">
                                <div className="font-medium text-gray-900">
                                  {attendee.firstName} {attendee.lastName}
                                </div>
                                <div className="text-sm text-gray-500">{attendee.email}</div>
                                {attendee.company && (
                                  <div className="text-xs text-gray-400">{attendee.company}</div>
                                )}
                              </div>
                            </label>
                          ))}
                        </div>
                      ) : (
                        <div className="p-8 text-center text-gray-500">
                          <Users className="h-12 w-12 mx-auto text-gray-300 mb-4" />
                          <p className="text-lg font-medium">No unassigned attendees</p>
                          <p className="text-sm">All attendees have been assigned to rooms.</p>
                        </div>
                      )}
                    </div>

                    {/* Assign Button */}
                    <Button
                      onClick={handleAssignAttendees}
                      disabled={selectedAttendees.size === 0}
                      className="w-full"
                    >
                      Assign {selectedAttendees.size} Attendee{selectedAttendees.size !== 1 ? 's' : ''}
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="h-full flex items-center justify-center">
                  <div className="text-center text-gray-500">
                    <Building className="h-16 w-16 mx-auto text-gray-300 mb-4" />
                    <p className="text-lg font-medium">Select a room</p>
                    <p className="text-sm">Choose a room from the list to view details and manage assignments.</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Create Room Modal */}
      <Modal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        title="Add New Room"
      >
        <CreateRoomForm
          onSubmit={handleCreateRoom}
          onCancel={() => setShowCreateModal(false)}
        />
      </Modal>

      {/* Edit Room Modal */}
      <Modal
        isOpen={showEditModal}
        onClose={() => setShowEditModal(false)}
        title="Edit Room"
      >
        <EditRoomForm
          room={editingRoom}
          onSubmit={handleUpdateRoom}
          onCancel={() => setShowEditModal(false)}
        />
      </Modal>
    </div>
  );
}

// Create Room Form Component
function CreateRoomForm({
  onSubmit,
  onCancel,
}: {
  onSubmit: (data: CreateRoomData) => void;
  onCancel: () => void;
}) {
  const [formData, setFormData] = useState<CreateRoomData>({
    name: '',
    capacity: 1,
    building: '',
    floor: '',
    notes: '',
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    
    try {
      await onSubmit(formData);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Input
        label="Room Name"
        value={formData.name}
        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
        disabled={loading}
        required
      />
      
      <Input
        label="Capacity"
        type="number"
        min="1"
        value={formData.capacity.toString()}
        onChange={(e) => setFormData({ ...formData, capacity: parseInt(e.target.value) || 1 })}
        disabled={loading}
        required
      />

      <Input
        label="Building"
        value={formData.building || ''}
        onChange={(e) => setFormData({ ...formData, building: e.target.value })}
        placeholder="e.g., Main Building, Tower A"
        disabled={loading}
      />

      <Input
        label="Floor"
        value={formData.floor || ''}
        onChange={(e) => setFormData({ ...formData, floor: e.target.value })}
        placeholder="e.g., 1st Floor, Ground Floor"
        disabled={loading}
      />

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Notes
        </label>
        <textarea
          value={formData.notes || ''}
          onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
          placeholder="Additional notes about the room..."
          disabled={loading}
          rows={3}
          className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-50 disabled:text-gray-500"
        />
      </div>

      <div className="flex justify-end space-x-3 pt-4">
        <Button type="button" variant="outline" onClick={onCancel} disabled={loading}>
          Cancel
        </Button>
        <Button type="submit" loading={loading}>
          Create Room
        </Button>
      </div>
    </form>
  );
}

// Edit Room Form Component
function EditRoomForm({
  room,
  onSubmit,
  onCancel,
}: {
  room: RoomWithAssignments | null;
  onSubmit: (data: UpdateRoomData) => void;
  onCancel: () => void;
}) {
  const [formData, setFormData] = useState<UpdateRoomData>({
    name: '',
    capacity: 1,
    building: '',
    floor: '',
    notes: '',
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (room) {
      setFormData({
        name: room.name,
        capacity: room.capacity,
        building: room.building || '',
        floor: room.floor || '',
        notes: room.notes || '',
      });
    }
  }, [room]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    
    try {
      await onSubmit(formData);
    } finally {
      setLoading(false);
    }
  };

  if (!room) return null;

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Input
        label="Room Name"
        value={formData.name || ''}
        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
        disabled={loading}
        required
      />
      
      <Input
        label="Capacity"
        type="number"
        min={room.assignedCount}
        value={formData.capacity?.toString() || ''}
        onChange={(e) => setFormData({ ...formData, capacity: parseInt(e.target.value) || 1 })}
        disabled={loading}
        required
      />
      {room.assignedCount > 0 && (
        <p className="text-sm text-gray-500">
          Cannot reduce capacity below {room.assignedCount} (currently assigned)
        </p>
      )}

      <Input
        label="Building"
        value={formData.building || ''}
        onChange={(e) => setFormData({ ...formData, building: e.target.value })}
        placeholder="e.g., Main Building, Tower A"
        disabled={loading}
      />

      <Input
        label="Floor"
        value={formData.floor || ''}
        onChange={(e) => setFormData({ ...formData, floor: e.target.value })}
        placeholder="e.g., 1st Floor, Ground Floor"
        disabled={loading}
      />

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Notes
        </label>
        <textarea
          value={formData.notes || ''}
          onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
          placeholder="Additional notes about the room..."
          disabled={loading}
          rows={3}
          className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-50 disabled:text-gray-500"
        />
      </div>

      <div className="flex justify-end space-x-3 pt-4">
        <Button type="button" variant="outline" onClick={onCancel} disabled={loading}>
          Cancel
        </Button>
        <Button type="submit" loading={loading}>
          Update Room
        </Button>
      </div>
    </form>
  );
}