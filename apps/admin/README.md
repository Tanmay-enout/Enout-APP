# Enout Admin Dashboard

A Next.js 14 admin dashboard for the Enout event management system with proper App Router structure and comprehensive UI components.

## Features

- **Email OTP Authentication**: Secure login system using email-based OTP
- **Responsive Dashboard**: Clean, modern UI built with Tailwind CSS
- **Route-Based Navigation**: Four main sections using Next.js App Router:
  - 📅 **Schedule**: Event schedule management with modal details
  - 👥 **Guests**: Guest management with filtering and stats
  - 🏨 **Rooms**: Room assignment and accommodation tracking
  - 📢 **Broadcast**: Message broadcasting with drafts/sent tabs

## Project Structure

```
src/
├── app/
│   ├── (auth)/
│   │   └── login/page.tsx           # OTP login page
│   ├── (dashboard)/
│   │   ├── layout.tsx               # Dashboard layout with nav
│   │   ├── page.tsx                 # Redirect to /schedule
│   │   ├── schedule/page.tsx        # Event schedule management
│   │   ├── guests/page.tsx          # Guest management with filters
│   │   ├── rooms/page.tsx           # Room assignment management
│   │   └── broadcast/
│   │       ├── page.tsx             # Drafts/Sent message tabs
│   │       └── new/page.tsx         # New broadcast composer
│   ├── api/route-handlers.md        # API endpoint documentation
│   ├── layout.tsx                   # Root layout
│   ├── page.tsx                     # Auth check and redirect
│   └── globals.css                  # Tailwind styles
└── lib/
    ├── auth.ts                      # Authentication utilities
    ├── api.ts                       # API client
    ├── types.ts                     # TypeScript types
    ├── use-toast.tsx                # Toast notification hook
    └── ui/                          # UI component primitives
        ├── Button.tsx
        ├── Input.tsx
        ├── Textarea.tsx
        ├── Select.tsx
        ├── Modal.tsx
        ├── Table.tsx
        ├── Tabs.tsx
        ├── Badge.tsx
        └── Spinner.tsx
```

## Setup

1. **Environment Variables**: Create `.env.local` with:
   ```
   NEXT_PUBLIC_API_URL=http://localhost:3001
   NEXT_PUBLIC_SEEDED_ADMIN_EMAIL=admin@example.com
   ```

2. **Install Dependencies**:
   ```bash
   npm install
   ```

3. **Run Development Server**:
   ```bash
   npm run dev
   ```

4. **Build for Production**:
   ```bash
   npm run build
   npm start
   ```

## Architecture

- **Next.js 14**: App Router with TypeScript and route groups
- **Tailwind CSS**: Utility-first styling with custom components
- **Local Storage**: Simple authentication state management
- **Mock Data**: Demo data for all dashboard sections
- **Toast Notifications**: Built-in notification system

## Authentication Flow

1. User navigates to app (redirected to `/login` if not authenticated)
2. User enters email address
3. System sends OTP to email via backend API
4. User enters OTP code
5. System verifies OTP and stores JWT token + user data
6. User is redirected to dashboard (`/schedule`)

## UI Components

The app includes a comprehensive set of reusable UI primitives:

- **Button**: Multiple variants (primary, secondary, outline, ghost, danger)
- **Input/Textarea**: Form inputs with labels, errors, and helper text
- **Select**: Dropdown select with options
- **Modal**: Accessible modal dialogs with backdrop
- **Table**: Data table with custom column rendering
- **Tabs**: Tab navigation component
- **Badge**: Status indicators with color variants
- **Spinner**: Loading indicators
- **Toast**: Notification system with auto-dismiss

## Dashboard Features

### Schedule Management
- Event list with details (title, time, location, type)
- Modal view for event details
- Mock data with different event types
- Add/edit event functionality (UI ready)

### Guest Management
- Guest list with status filtering
- Search by name, email, or company
- Statistics cards (total, invited, confirmed, checked-in)
- Room assignment tracking
- Import/export functionality (UI ready)

### Room Management
- Room status overview (available, occupied, maintenance)
- Occupancy statistics and capacity tracking
- Guest assignment management
- Filter by room type and status

### Message Broadcasting
- Draft and sent message management
- New message composer with preview
- Recipient targeting (all, confirmed, checked-in)
- Message status tracking

## API Integration

The app is ready to connect to your Nest.js API. See `src/app/api/route-handlers.md` for complete endpoint documentation.

Key endpoints:
- Authentication: `/auth/send-otp`, `/auth/verify-otp`
- Schedule: `/admin/schedule/*`
- Guests: `/admin/guests/*`
- Rooms: `/admin/rooming/*`
- Messages: `/admin/messages/*`

## Next Steps

The dashboard is fully functional with mock data. To connect to your API:

1. Ensure your Nest.js API is running on `localhost:3001`
2. Update the API client in `src/lib/api.ts` if needed
3. Replace mock data with real API calls
4. Add form validation and error handling as needed
5. Implement real-time updates if required

The UI is production-ready and follows modern design patterns with proper accessibility and responsive design.
