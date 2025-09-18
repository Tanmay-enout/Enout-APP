export type GuestStatus = 'invited' | 'registered' | 'checked_in' | 'declined' | 'pending';
export type GuestRSVP = 'yes' | 'no' | 'maybe' | 'pending';

export interface Guest {
  id: string;
  name: string;
  email: string;
  company?: string;
  role?: string;
  status: GuestStatus;
  rsvp?: GuestRSVP;
  tags?: string[];
  notes?: string;
  lastEmailAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface GuestFilters {
  search: string;
  status: GuestStatus[];
  rsvp: GuestRSVP[];
  tags: string[];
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
  name: string;
  email: string;
  company?: string;
  role?: string;
  status: GuestStatus;
  rsvp?: GuestRSVP;
  tags?: string[];
  notes?: string;
}

export interface UpdateGuestData extends Partial<CreateGuestData> {
  id: string;
}

export interface CSVImportData {
  headers: string[];
  rows: Record<string, string>[];
  mapping: Record<string, string>;
}
