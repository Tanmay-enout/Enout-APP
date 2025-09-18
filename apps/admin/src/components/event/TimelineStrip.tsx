'use client';

import { format } from 'date-fns';
import { Download } from 'lucide-react';
import { Event } from '../../lib/types';
import Button from '../../lib/ui/Button';
import { exportItineraryToCSV, exportItineraryToICS, getSessionsForEvent } from '../../lib/exportUtils';

interface TimelineStripProps {
  event: Event;
}

export default function TimelineStrip({ event }: TimelineStripProps) {
  const startDate = new Date(event.startDate);
  const endDate = new Date(event.endDate);

  const handleExport = () => {
    const sessions = getSessionsForEvent(event.id);
    exportItineraryToCSV(sessions, event.name);
  };

  const handleExportICS = () => {
    const sessions = getSessionsForEvent(event.id);
    exportItineraryToICS(sessions, event.name);
  };

  return (
    <div className="bg-gray-100 border-b border-gray-200 px-4 md:px-6 py-4" data-testid="timeline-strip">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between space-y-3 md:space-y-0">
        {/* Event Details */}
        <div className="flex flex-col sm:flex-row sm:items-center space-y-2 sm:space-y-0 sm:space-x-6 text-sm" data-testid="event-dates">
          <div>
            <span className="text-gray-500 font-medium">Start Date:</span>{' '}
            <span className="text-gray-900 font-semibold">{format(startDate, 'd MMMM yyyy')}</span>
          </div>
          <div>
            <span className="text-gray-500 font-medium">End Date:</span>{' '}
            <span className="text-gray-900 font-semibold">{format(endDate, 'd MMMM yyyy')}</span>
          </div>
          <div>
            <span className="text-gray-500 font-medium">Time Zone:</span>{' '}
            <span className="text-gray-900 font-semibold">{event.timezone}</span>
          </div>
        </div>
        
        {/* Export Buttons - Always visible */}
        <div className="flex items-center space-x-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleExport}
            className="flex items-center space-x-2"
          >
            <Download className="h-4 w-4" />
            <span className="hidden sm:inline">CSV</span>
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportICS}
            className="flex items-center space-x-2"
          >
            <Download className="h-4 w-4" />
            <span className="hidden sm:inline">ICS</span>
          </Button>
        </div>
      </div>
    </div>
  );
}
