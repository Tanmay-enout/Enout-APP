import { format } from 'date-fns';
import { Event } from './types';

// Mock session data type - replace with real session type when available
interface Session {
  id: string;
  title: string;
  start: string;
  end: string;
  location?: string;
  description?: string;
  track?: string;
}

// CSV Export
export function exportItineraryToCSV(sessions: Session[], eventName: string): void {
  const csvContent = [
    ['Title', 'Start Date', 'Start Time', 'End Date', 'End Time', 'Location', 'Track', 'Description'],
    ...sessions.map(session => {
      const startDate = new Date(session.start);
      const endDate = new Date(session.end);
      
      return [
        session.title,
        format(startDate, 'yyyy-MM-dd'),
        format(startDate, 'HH:mm'),
        format(endDate, 'yyyy-MM-dd'),
        format(endDate, 'HH:mm'),
        session.location || '',
        session.track || '',
        session.description || ''
      ];
    })
  ].map(row => row.map(field => `"${field}"`).join(',')).join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  
  const eventSlug = eventName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const dateStr = format(new Date(), 'yyyyMMdd');
  const filename = `itinerary-${eventSlug}-${dateStr}.csv`;
  
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

// ICS Export (simplified version)
export function exportItineraryToICS(sessions: Session[], eventName: string): void {
  const icsContent = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Enout//Event Calendar//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    ...sessions.map(session => {
      const startDate = new Date(session.start);
      const endDate = new Date(session.end);
      
      // Format dates for ICS (YYYYMMDDTHHMMSSZ)
      const formatICSDate = (date: Date) => {
        return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
      };
      
      return [
        'BEGIN:VEVENT',
        `UID:${session.id}@enout.com`,
        `DTSTART:${formatICSDate(startDate)}`,
        `DTEND:${formatICSDate(endDate)}`,
        `SUMMARY:${session.title}`,
        session.location ? `LOCATION:${session.location}` : '',
        session.description ? `DESCRIPTION:${session.description}` : '',
        'END:VEVENT'
      ].filter(line => line !== '');
    }),
    'END:VCALENDAR'
  ].join('\n');

  const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  
  const eventSlug = eventName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const dateStr = format(new Date(), 'yyyyMMdd');
  const filename = `itinerary-${eventSlug}-${dateStr}.ics`;
  
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

// Get sessions for an event (mock implementation)
export function getSessionsForEvent(eventId: string): Session[] {
  // This would normally fetch from API
  // For now, return mock data
  return [
    {
      id: '1',
      title: 'Monday Wake-Up Hour',
      start: '2025-09-15T08:00:00',
      end: '2025-09-15T09:00:00',
      location: 'Main Hall',
      description: 'Morning welcome session',
      track: 'General'
    },
    {
      id: '2',
      title: 'Health Benefits Walkthrough',
      start: '2025-09-15T10:00:00',
      end: '2025-09-15T11:00:00',
      location: 'Conference Room A',
      description: 'Overview of health benefits package',
      track: 'HR'
    },
    {
      id: '3',
      title: 'Happy Hour',
      start: '2025-09-15T16:00:00',
      end: '2025-09-15T17:00:00',
      location: 'Lounge',
      description: 'Networking and drinks',
      track: 'Social'
    }
  ];
}
