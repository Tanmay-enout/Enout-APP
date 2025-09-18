# API Route Handlers Documentation

This document maps each UI call in the Admin Dashboard to the exact API route and method expected from the Nest.js backend.

## Authentication

### Login Flow
| UI Action | API Route | Method | Payload | Response | Notes |
|-----------|-----------|--------|---------|----------|-------|
| Request OTP | `/auth/request-otp` | POST | `{ email: string }` | `{ ok: true }` | Reuses attendee OTP endpoint |
| Verify OTP | `/auth/verify-otp` | POST | `{ email: string, code: string }` | `{ accessToken: string, refreshToken?: string, user: User }` | Server validates ADMIN/HR role |

## Schedule Management

### Events CRUD
| UI Action | API Route | Method | Payload | Response | Notes |
|-----------|-----------|--------|---------|----------|-------|
| Load events | `/admin/events` | GET | - | `Event[]` | List all events |
| Create event | `/admin/events` | POST | `CreateEventData` | `Event` | New event creation |
| Update event | `/admin/events/:id` | PUT | `CreateEventData` | `Event` | Update existing event |
| Delete event | `/admin/events/:id` | DELETE | - | `void` | Permanent deletion |

**CreateEventData Interface:**
```typescript
{
  name: string;
  description?: string;
  startDate: string; // ISO datetime
  endDate: string;   // ISO datetime
  timezone: string;
}
```

## Guest Management

### Guest Operations
| UI Action | API Route | Method | Payload | Response | Notes |
|-----------|-----------|--------|---------|----------|-------|
| Load guests | `/admin/guests` | GET | - | `Attendee[]` | All attendees |
| Invite selected | `/admin/guests/invite` | POST | `{ ids: string[] }` | `void` | Send invitations |
| Bulk import CSV | `/admin/guests/bulk` | POST | `{ rows: any[] }` | `void` | Upsert from CSV data |
| Export CSV | `/admin/guests/export?format=csv` | GET | - | `string` | CSV content |

**Expected CSV Format:**
- Headers: `inviteEmail`, `firstName`, `lastName`, `countryCode`, `phone`
- All fields optional except `inviteEmail`

## Room Management

### Room Operations
| UI Action | API Route | Method | Payload | Response | Notes |
|-----------|-----------|--------|---------|----------|-------|
| Load rooms | `/admin/rooms` | GET | - | `Room[]` | All rooms with assigned guests |
| Create room | `/admin/rooms` | POST | `CreateRoomData` | `Room` | New room creation |
| Assign guests | `/admin/rooms/:roomId/assign` | POST | `{ attendeeIds: string[] }` | `void` | Assign guests to room |

**CreateRoomData Interface:**
```typescript
{
  name: string;
  category?: string;
  maxGuests: number;
}
```

## Broadcast Management

### Broadcast Operations
| UI Action | API Route | Method | Payload | Response | Notes |
|-----------|-----------|--------|---------|----------|-------|
| Load drafts | `/admin/broadcast/drafts` | GET | - | `Broadcast[]` | Draft messages |
| Load sent | `/admin/broadcast/sent` | GET | - | `Broadcast[]` | Sent messages |
| Create broadcast | `/admin/broadcast` | POST | `CreateBroadcastData` | `Broadcast` | New broadcast |
| Presign upload | `/admin/uploads/presign` | POST | `{ filename: string, contentType: string }` | `PresignResponse` | S3 presigned URL |

**CreateBroadcastData Interface:**
```typescript
{
  recipients: string[]; // attendee IDs
  subject: string;
  body: string;
  attachments?: { name: string; url: string }[];
}
```

**PresignResponse Interface:**
```typescript
{
  uploadUrl: string;  // S3 presigned PUT URL
  publicUrl: string;  // Public access URL after upload
}
```

## Data Models Expected from Backend

### User (from auth response)
```typescript
{
  id: string;
  email: string;
  name?: string | null;
  role: 'ADMIN' | 'HR' | 'ATTENDEE';
}
```

### Event
```typescript
{
  id: string;
  name: string;
  description?: string | null;
  startDate: string; // ISO datetime
  endDate: string;   // ISO datetime
  timezone: string;
  createdAt?: string;
  updatedAt?: string;
}
```

### Attendee
```typescript
{
  id: string;
  eventId?: string | null;
  inviteEmail: string;
  firstName?: string | null;
  lastName?: string | null;
  countryCode?: string | null;
  phone?: string | null;
  invitationStatus: 'INVITED' | 'ACCEPTED' | 'DECLINED' | 'PENDING';
  createdAt?: string;
  updatedAt?: string;
}
```

### Room
```typescript
{
  id: string;
  name: string;
  category?: string | null;
  maxGuests: number;
  guests: { id: string; inviteEmail: string }[]; // Assigned attendees
}
```

### Broadcast
```typescript
{
  id: string;
  subject: string;
  body: string;
  createdAt: string;
  status: 'DRAFT' | 'SENT';
  attachments?: { name: string; url: string }[];
}
```

## Authorization Requirements

All `/admin/*` routes require:
- Valid JWT token in `Authorization: Bearer <token>` header
- User role must be `ADMIN` or `HR`
- Server should return `401` for invalid/missing tokens
- Server should return `403` for insufficient permissions

## Error Handling

Expected error responses:
- `401 Unauthorized`: Invalid/missing token → triggers logout
- `403 Forbidden`: Insufficient permissions
- `400 Bad Request`: Validation errors
- `404 Not Found`: Resource not found
- `500 Internal Server Error`: Server errors

## File Upload Flow

1. **Client**: Select files in New Broadcast page
2. **Client**: Call `/admin/uploads/presign` with filename and content type
3. **Server**: Return presigned S3 URL and public URL
4. **Client**: PUT file directly to S3 using presigned URL
5. **Client**: Store public URL in attachments array
6. **Client**: Submit broadcast with attachment URLs

## Notes for Backend Implementation

1. **OTP Reuse**: The admin login reuses existing attendee OTP endpoints but validates admin roles server-side
2. **Room Assignment**: When assigning guests to rooms, the backend should handle removing them from previous room assignments
3. **CSV Import**: The bulk upsert should handle both creating new attendees and updating existing ones based on email
4. **Broadcast Status**: New broadcasts should default to 'DRAFT' status unless immediately sent
5. **File Storage**: Presigned URLs should have appropriate expiration times (e.g., 1 hour for upload, permanent for public access)

## Configuration

Ensure these environment variables are set:
- `NEXT_PUBLIC_API_URL=http://localhost:3001` (or your backend URL)
- `NEXT_PUBLIC_SEEDED_ADMIN_EMAIL=admin@example.com` (optional, for dev convenience)

## Testing Endpoints

You can test the admin dashboard by ensuring your backend implements these exact routes with the expected payloads and responses. Any deviation from these specifications should be updated in `/lib/api.ts` accordingly.