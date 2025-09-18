'use client';

import { useState } from 'react';
import { format } from 'date-fns';
import { createEvent } from 'ics';
import Button from '../../lib/ui/Button';
import { Event, CalendarItem } from '../../lib/types';
import { toast } from '../../lib/use-toast';

interface ExportMenuProps {
  event: Event;
  sessions: CalendarItem[];
  disabled?: boolean;
}

export default function ExportMenu({ event, sessions, disabled = false }: ExportMenuProps) {
  const [exportingICS, setExportingICS] = useState(false);
  const [exportingCSV, setExportingCSV] = useState(false);

  const handleExportICS = async () => {
    if (sessions.length === 0) {
      toast('No sessions to export');
      return;
    }

    setExportingICS(true);
    try {
      // Create ICS events for all sessions in the itinerary
      const icsEvents = sessions
        .sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime())
        .map(session => {
          const startDate = new Date(session.start);
          const endDate = new Date(session.end);
          
          const { error, value } = createEvent({
            title: session.title,
            description: [
              `Event: ${event.name}`,
              session.description && `Description: ${session.description}`,
              session.location && `Location: ${session.location}`,
              session.track && `Track: ${session.track}`,
              `Timezone: ${event.timezone}`,
            ].filter(Boolean).join('\n'),
            location: session.location || '',
            start: [
              startDate.getFullYear(),
              startDate.getMonth() + 1,
              startDate.getDate(),
              startDate.getHours(),
              startDate.getMinutes()
            ],
            end: [
              endDate.getFullYear(),
              endDate.getMonth() + 1,
              endDate.getDate(),
              endDate.getHours(),
              endDate.getMinutes()
            ],
            status: 'CONFIRMED',
            busyStatus: 'BUSY',
            categories: [event.name, session.track].filter(Boolean) as string[],
            organizer: { name: 'Event Organizer', email: 'organizer@example.com' },
          });
          
          if (error) {
            console.error('Error creating ICS event:', error);
            return null;
          }
          return value;
        })
        .filter(Boolean);

      if (icsEvents.length === 0) {
        toast('Failed to create calendar events');
        return;
      }

      // Join all ICS events into a single calendar file
      const calendar = icsEvents.join('');
      const blob = new Blob([calendar], { type: 'text/calendar;charset=utf-8' });
      const url = window.URL.createObjectURL(blob);
      
      // Trigger download
      const a = document.createElement('a');
      a.href = url;
      a.download = `${event.name.replace(/[^a-zA-Z0-9\s]/g, '').replace(/\s+/g, '-')}-itinerary.ics`;
      document.body.appendChild(a);
      a.click();
      
      // Cleanup
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      
      toast(`Exported ${sessions.length} sessions to calendar file`);
    } catch (error) {
      console.error('ICS export error:', error);
      toast('Failed to export itinerary');
    } finally {
      setExportingICS(false);
    }
  };

  const handleExportCSV = () => {
    if (sessions.length === 0) {
      toast('No sessions to export');
      return;
    }

    setExportingCSV(true);
    try {
      // CSV format: title,start,end,location,description
      const headers = ['title', 'start', 'end', 'location', 'description'];
      const sortedSessions = [...sessions].sort((a, b) => 
        new Date(a.start).getTime() - new Date(b.start).getTime()
      );
      
      const csvRows = [
        headers.join(','),
        ...sortedSessions.map(session => [
          `"${session.title.replace(/"/g, '""')}"`,
          `"${format(new Date(session.start), 'yyyy-MM-dd HH:mm:ss')}"`,
          `"${format(new Date(session.end), 'yyyy-MM-dd HH:mm:ss')}"`,
          `"${(session.location || '').replace(/"/g, '""')}"`,
          `"${(session.description || '').replace(/"/g, '""')}"`,
        ].join(','))
      ];

      const csvContent = csvRows.join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8' });
      const url = window.URL.createObjectURL(blob);
      
      // Trigger download
      const a = document.createElement('a');
      a.href = url;
      a.download = `${event.name.replace(/[^a-zA-Z0-9\s]/g, '').replace(/\s+/g, '-')}-itinerary.csv`;
      document.body.appendChild(a);
      a.click();
      
      // Cleanup
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      
      toast(`Exported ${sessions.length} sessions to CSV`);
    } catch (error) {
      console.error('CSV export error:', error);
      toast('Failed to export CSV');
    } finally {
      setExportingCSV(false);
    }
  };

  return (
    <div className="flex flex-col space-y-2 min-w-[160px]">
      <Button
        variant="outline"
        size="sm"
        onClick={handleExportICS}
        disabled={disabled || exportingICS || sessions.length === 0}
        loading={exportingICS}
        className="w-full justify-start"
      >
        📅 Export ICS
      </Button>
      
      <Button
        variant="outline"
        size="sm"
        onClick={handleExportCSV}
        disabled={disabled || exportingCSV || sessions.length === 0}
        loading={exportingCSV}
        className="w-full justify-start"
      >
        📊 Export CSV
      </Button>

      {sessions.length === 0 && (
        <div className="text-xs text-gray-400 px-3 py-2 text-center">
          No sessions to export
        </div>
      )}
      
      {sessions.length > 0 && (
        <div className="text-xs text-gray-500 px-3 py-1 border-t border-gray-200">
          {sessions.length} session{sessions.length !== 1 ? 's' : ''} available
        </div>
      )}
    </div>
  );
}
