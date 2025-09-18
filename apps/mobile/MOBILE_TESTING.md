# Mobile UI Smoke Test Setup

This document describes the mobile UI smoke test implementation with dev flags and mocks for the Enout mobile app.

## Overview

The mobile app now includes a comprehensive testing setup that allows for end-to-end UI testing without requiring a live API. This is achieved through:

- **Dev flags** to enable/disable mock mode
- **In-memory mocks** with realistic test data
- **QA shortcuts** for quick navigation to different flows
- **Hidden triggers** for easy access to testing tools

## Quick Start

### 1. Start the app in test mode

```bash
# From the repo root
pnpm --filter @enout/mobile start:test
```

This will:
- Set `EXPO_PUBLIC_USE_MOBILE_MOCKS=true`
- Clear the cache (`-c` flag)
- Start the Expo development server

### 2. Access the DevQA menu

On the splash screen, **tap the "Enout" logo 5 times** to open the DevQA menu.

### 3. Run the validation checklist

Follow the validation checklist below to test all flows.

## Test Data

### Invited User
- **Email**: `invited@enout.local`
- **OTP Code**: `12345`
- **Phone**: `+91 99999 99999`
- **Event**: Phuket Offsite
- **Status**: All tasks pending initially

### Not Invited User
- **Email**: Any email other than `invited@enout.local`
- **Result**: Shows "not associated" screen

### Mock Data Includes
- **3 messages** (2 unread, 1 read)
- **6 sessions** across 3 days
- **3 tasks**: ID Upload, Registration Form, Phone Verification
- **User profile** with basic information

## Validation Checklist

### A. Invite Flow
1. **Splash → Email**: Enter `invited@enout.local`
2. **Send OTP**: Tap "Send OTP" button
3. **Verify**: Enter OTP code `12345`
4. **Accept Invitation**: See "Accept Invitation" screen
5. **Navigate to Tasks**: Tap "Accept" → land on Tasks screen

### B. Tasks (H)
1. **Three rows visible**: Upload ID, Complete Registration Form, Verify Phone
2. **All pending**: All tasks show "Pending" status initially

### C. ID Upload (I)
1. **Tap Upload ID**: Choose "Passport"
2. **Pick from gallery OR take photo**: Use mock image picker
3. **Continue**: Proceed to preview
4. **Confirm**: Tap "I confirm..." button
5. **Return to Tasks**: Upload ID now shows "Completed"

### D. Registration Form (H-form)
1. **Tap Complete Registration Form**: Fill required fields
2. **Continue**: Submit the form
3. **Return to Tasks**: Registration Form now shows "Completed"

### E. Phone Verification (H-phone)
1. **Tap Verify Phone**: Enter `+91 99999 99999`
2. **Continue**: Proceed to OTP screen
3. **Enter OTP**: Use mock OTP `12345`
4. **Verify Code**: Complete verification
5. **Return to Tasks**: Phone Verification now shows "Completed"

### F. Inbox (J)
1. **Navigate to Mail tab**: Use bottom navigation
2. **See message list**: 3 messages visible
3. **Green "New" pills**: 2 messages show unread indicator
4. **Open message**: Tap on a message
5. **View details**: See sender, subject, body, attachment chip
6. **Acknowledge**: Tap "Acknowledge" button
7. **Return to list**: Green pill gone for that message

### G. Schedule (K)
1. **Navigate to Schedule tab**: Use bottom navigation
2. **Day chips**: See day navigation across the top
3. **Timeline**: See sessions listed below
4. **Green now-line**: Today shows current time indicator (if within range)
5. **Tap session**: Opens Event Details (L)
6. **Event Details**: Shows cover, about, itinerary, Location button
7. **Location button**: Opens Maps (simulator will open Apple/Google Maps)

### H. Profile (M)
1. **Navigate to Profile tab**: Use bottom navigation
2. **View profile**: See avatar (initials), email, city
3. **Documents section**: If ID uploaded, shows "Uploaded ID"
4. **Preview document**: Tap to preview uploaded ID
5. **Edit profile**: Change city and save
6. **Persist changes**: Mock data updates and reflects in UI

### I. Not-invited Guard
1. **From DevQA menu**: Tap "Start → Not invited"
2. **Email OTP flow**: Enter non-invited email
3. **Not associated screen**: Shows page 4 with "Enter alternate email" button

## DevQA Menu Features

The DevQA menu (accessible by tapping logo 5x on splash) provides:

### Authentication Flows
- **Start → Email (Invited)**: Pre-fills `invited@enout.local`
- **Start → Not Invited**: Pre-fills random email

### Task Management
- **Open Tasks**: Skip invite flow, go directly to tasks
- **Mark Reg Form Completed**: Update task status
- **Mark ID Upload Completed**: Update task status
- **Mark Phone Verified**: Update task status

### Main App Screens
- **Open Inbox**: Navigate to messages
- **Open Schedule**: Navigate to event schedule
- **Open Profile**: Navigate to user profile

## File Structure

```
apps/mobile/
├── src/
│   ├── config/
│   │   └── flags.ts                 # Dev flag configuration
│   ├── mocks/
│   │   └── mobileMocks.ts           # Mock API handlers
│   └── screens/
│       └── DevQA.tsx                # QA testing screen
├── app/
│   ├── dev-qa.tsx                   # Route for DevQA screen
│   └── splash.tsx                   # Updated with tap trigger
├── libs/
│   └── mobileApi.ts                 # Updated with mock branching
├── package.json                     # Updated with test scripts
├── app.json                         # Updated with mock config
└── test-mocks.js                    # Mock testing script
```

## Environment Variables

- `EXPO_PUBLIC_USE_MOBILE_MOCKS`: Set to `'true'` to enable mocks
- When enabled, all API calls are intercepted and return mock data
- When disabled, normal API calls are made

## Scripts

```bash
# Start with mocks enabled
pnpm --filter @enout/mobile start:test

# Start with real API
pnpm --filter @enout/mobile start:real

# Test mock functionality
node test-mocks.js
```

## Important Notes

- **Dev-only**: All mock functionality is guarded by `USE_MOBILE_MOCKS` flag
- **No API changes**: Admin and API code remain unchanged
- **In-memory storage**: Mock data is stored in memory and resets on app restart
- **Realistic delays**: Mock functions include simulated network delays
- **Comprehensive coverage**: All H→M screens are covered with appropriate mock data

## Troubleshooting

### Mocks not working
1. Ensure `EXPO_PUBLIC_USE_MOBILE_MOCKS=true` is set
2. Restart the Expo server with `-c` flag to clear cache
3. Check console for any import errors

### DevQA menu not accessible
1. Ensure mocks are enabled
2. Tap the "Enout" logo exactly 5 times within 2 seconds
3. Check that the tap counter appears on splash screen

### Mock data not updating
1. Mock data is in-memory and resets on app restart
2. Use DevQA menu buttons to update task statuses
3. Check that mock functions are being called (console logs)

## Success Criteria

✅ All screens render without clipping  
✅ Tabs maintain state correctly  
✅ Mock flow works end-to-end  
✅ No network calls made when mocks enabled  
✅ DevQA menu accessible and functional  
✅ All validation checklist items pass  
✅ Not-invited guard works correctly  

The mobile UI smoke test is now ready for comprehensive testing of all user flows without requiring a live API backend.


