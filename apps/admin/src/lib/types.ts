export type Role = 'ADMIN' | 'HR' | 'ATTENDEE';

export interface User {
  id: string;
  email: string;
  name?: string | null;
  role: Role;
}

export interface Event {
  id: string;
  name: string;
  description?: string | null;
  startDate: string; // ISO
  endDate: string;   // ISO
  timezone: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface Attendee {
  id: string;
  eventId?: string | null;
  inviteEmail: string;
  firstName?: string | null;
  lastName?: string | null;
  countryCode?: string | null;
  phone?: string | null;
  invitationStatus: 'INVITED' | 'ACCEPTED' | 'DECLINED' | 'PENDING';
  company?: string | null;
  role?: string | null;
  tags?: string[];
  rsvpStatus?: 'PENDING' | 'CONFIRMED' | 'DECLINED' | 'MAYBE';
  checkInStatus?: 'NOT_CHECKED_IN' | 'CHECKED_IN';
  notes?: string | null;
  checkedInAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface Room {
  id: string;
  eventId: string;
  name: string;
  capacity: number;
  building?: string | null;
  floor?: string | null;
  notes?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface RoomWithAssignments extends Room {
  assignedCount: number;
  availableCapacity: number;
  assignedGuests?: Array<{
    id: string;
    firstName?: string | null;
    lastName?: string | null;
    email: string;
    company?: string | null;
    status: string;
    assignedAt: string;
  }>;
}

export interface UnassignedAttendee {
  id: string;
  firstName?: string | null;
  lastName?: string | null;
  email: string;
  company?: string | null;
  status: string;
}

export interface Broadcast {
  id: string;
  subject: string;
  body: string;
  createdAt: string;
  updatedAt?: string;
  status: 'DRAFT' | 'SENT' | 'PROCESSING' | 'FAILED' | 'CANCELED';
  attachments?: { name: string; url: string }[];
  audience?: {
    type: 'all' | 'invited' | 'registered' | 'checked-in';
    tags?: string[];
    roles?: string[];
  };
  recipients?: BroadcastRecipient[];
  sentAt?: string;
  deliveredCount?: number;
  failedCount?: number;
  totalCount?: number;
}

export interface BroadcastRecipient {
  id: string;
  email: string;
  status: 'sent' | 'delivered' | 'failed' | 'pending';
  sentAt?: string;
  error?: string;
}

// API Response wrapper
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

// Pagination helper
export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

// Form data types
export interface CreateEventData {
  name: string;
  description?: string;
  startDate: string; // ISO datetime
  endDate: string;   // ISO datetime
  timezone: string;
}

export interface CreateRoomData {
  name: string;
  capacity: number;
  building?: string;
  floor?: string;
  notes?: string;
}

export interface UpdateRoomData {
  name?: string;
  capacity?: number;
  building?: string;
  floor?: string;
  notes?: string;
}

export interface PaginationQuery {
  page?: number;
  limit?: number;
  search?: string;
}

export interface PaginatedRoomsResponse {
  rooms: RoomWithAssignments[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface PaginatedAttendeesResponse {
  attendees: UnassignedAttendee[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface CreateBroadcastData {
  recipients: string[]; // attendee IDs
  subject: string;
  body: string;
  attachments?: { name: string; url: string }[];
}

export interface PresignResponse {
  uploadUrl: string;
  publicUrl: string;
}

export interface CalendarItem {
  id: string;
  eventId: string;
  title: string;
  description?: string | null;
  start: string; // ISO
  end: string;   // ISO
  location?: string | null;
  track?: string | null;
  color?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

// Guest List specific types
export interface GuestFilters {
  search: string;
  status: string[];
  tags: string[];
  rsvp: string[];
  company: string;
}

export interface GuestStats {
  total: number;
  invited: number;
  registered: number;
  checkedIn: number;
  declined: number;
}

export interface CreateGuestData {
  inviteEmail: string;
  firstName?: string;
  lastName?: string;
  company?: string;
  role?: string;
  tags?: string[];
  notes?: string;
  countryCode?: string;
  phone?: string;
}

export interface UpdateGuestData extends Partial<CreateGuestData> {
  id: string;
  invitationStatus?: 'INVITED' | 'ACCEPTED' | 'DECLINED' | 'PENDING';
  rsvpStatus?: 'PENDING' | 'CONFIRMED' | 'DECLINED' | 'MAYBE';
  checkInStatus?: 'NOT_CHECKED_IN' | 'CHECKED_IN';
  checkedInAt?: string | null;
}

export interface CSVImportData {
  headers: string[];
  rows: Record<string, string>[];
  mapping: Record<string, string>;
}

export interface TableColumn {
  id: string;
  header: string;
  accessorKey?: string;
  cell?: (props: any) => React.ReactNode;
  enableSorting?: boolean;
  enableResizing?: boolean;
  size?: number;
  minSize?: number;
  maxSize?: number;
}
