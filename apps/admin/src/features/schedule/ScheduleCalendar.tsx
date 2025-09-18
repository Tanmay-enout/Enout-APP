'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import multiMonthPlugin from '@fullcalendar/multimonth';
import interactionPlugin from '@fullcalendar/interaction';
import listPlugin from '@fullcalendar/list';
import { 
  EventInput, 
  EventClickArg, 
  EventChangeArg, 
  DateSelectArg,
  ViewMountArg,
} from '@fullcalendar/core';
import { format, parseISO } from 'date-fns';
import Button from '../../lib/ui/Button';
import Spinner from '../../lib/ui/Spinner';
import { CalendarItem, Event } from '../../lib/types';
import ExportMenu from './ExportMenu';

interface ScheduleCalendarProps {
  event: Event;
  sessions: CalendarItem[];
  loading?: boolean;
  onCreateSession: (data: Partial<CalendarItem>) => Promise<void>;
  onUpdateSession: (id: string, data: Partial<CalendarItem>) => Promise<void>;
  onDeleteSession: (id: string) => Promise<void>;
  onEditSession?: (session: CalendarItem) => void;
}

interface TimeRailItem {
  time: string;
  top: number;
}

export default function ScheduleCalendar({
  event,
  sessions,
  loading = false,
  onCreateSession,
  onUpdateSession,
  onDeleteSession,
  onEditSession,
}: ScheduleCalendarProps) {
  const calendarRef = useRef<FullCalendar>(null);
  const rightTimeRailRef = useRef<HTMLDivElement>(null);
  const [currentView, setCurrentView] = useState('timeGridWeek');
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [timeRailItems, setTimeRailItems] = useState<TimeRailItem[]>([]);
  const [apiError, setApiError] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);

  // Convert sessions to FullCalendar events
  const calendarEvents: EventInput[] = sessions.map((session) => ({
    id: session.id,
    title: session.title,
    start: session.start,
    end: session.end,
    backgroundColor: session.color || '#3B82F6',
    borderColor: session.color || '#3B82F6',
    textColor: '#FFFFFF',
    extendedProps: {
      originalSession: session,
      description: session.description,
      location: session.location,
      track: session.track,
    },
  }));

  // View configurations
  const viewButtons = [
    { id: 'timeGridDay', label: 'Day', icon: '📅' },
    { id: 'timeGridWeek', label: 'Week', icon: '📊' },
    { id: 'dayGridMonth', label: 'Month', icon: '🗓️' },
    { id: 'multiMonthYear', label: 'Year', icon: '📆' },
  ];

  // Handle view change
  const handleViewChange = (viewId: string) => {
    setCurrentView(viewId);
    const calendarApi = calendarRef.current?.getApi();
    if (calendarApi) {
      calendarApi.changeView(viewId);
    }
  };

  // Handle date/time selection for new sessions
  const handleDateSelect = useCallback(async (selectInfo: DateSelectArg) => {
    setApiError(null);
    
    const newSession: Partial<CalendarItem> = {
      title: 'New Session',
      start: selectInfo.startStr,
      end: selectInfo.endStr,
      eventId: event.id,
    };

    if (onEditSession) {
      // Use external modal
      onEditSession(newSession as CalendarItem);
    } else {
      // Use internal creation with optimistic loading
      setIsCreating(true);
      try {
        await onCreateSession(newSession);
      } catch (error: any) {
        setApiError(error.message || 'Failed to create session');
      } finally {
        setIsCreating(false);
      }
    }

    // Clear selection
    selectInfo.view.calendar.unselect();
  }, [event.id, onCreateSession, onEditSession]);

  // Handle session click
  const handleEventClick = useCallback((clickInfo: EventClickArg) => {
    const originalSession = clickInfo.event.extendedProps.originalSession as CalendarItem;
    if (onEditSession) {
      onEditSession(originalSession);
    }
  }, [onEditSession]);

  // Handle session drag/resize
  const handleEventChange = useCallback(async (changeInfo: EventChangeArg) => {
    const originalSession = changeInfo.event.extendedProps.originalSession as CalendarItem;
    
    setApiError(null);
    setIsUpdating(true);
    
    try {
      await onUpdateSession(originalSession.id, {
        start: changeInfo.event.startStr,
        end: changeInfo.event.endStr,
      });
    } catch (error: any) {
      // Revert the change on error
      changeInfo.revert();
      setApiError(error.message || 'Failed to update session');
      console.error('Failed to update session:', error);
    } finally {
      setIsUpdating(false);
    }
  }, [onUpdateSession]);

  // Generate time rail items based on calendar settings
  const generateTimeRailItems = useCallback(() => {
    if (!currentView.includes('timeGrid')) {
      setTimeRailItems([]);
      return;
    }

    const items: TimeRailItem[] = [];
    const startHour = 7; // slotMinTime
    const endHour = 22;  // slotMaxTime
    const slotHeight = 48; // Approximate FullCalendar slot height
    
    for (let hour = startHour; hour <= endHour; hour++) {
      const time12 = hour === 0 ? '12:00am' 
                   : hour < 12 ? `${hour}:00am`
                   : hour === 12 ? '12:00pm'
                   : `${hour - 12}:00pm`;
      
      items.push({
        time: time12,
        top: (hour - startHour) * slotHeight * 2, // *2 for 30-min slots
      });
    }

    setTimeRailItems(items);
  }, [currentView]);

  // Update time rail when view changes
  const handleViewMount = useCallback((mountInfo: ViewMountArg) => {
    setCurrentView(mountInfo.view.type);
    setTimeout(() => generateTimeRailItems(), 100);
  }, [generateTimeRailItems]);

  // Update time rail when view or sessions change
  useEffect(() => {
    generateTimeRailItems();
  }, [generateTimeRailItems, sessions]);

  // Calculate event date range
  const eventStartDate = parseISO(event.startDate);
  const eventEndDate = parseISO(event.endDate);
  const eventDuration = Math.ceil((eventEndDate.getTime() - eventStartDate.getTime()) / (1000 * 60 * 60 * 24));

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center bg-white">
        <div className="text-center">
          <Spinner size="lg" />
          <p className="mt-4 text-gray-600">Loading calendar...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col bg-white">
      {/* Header with Event Info and Controls */}
      <div className="border-b border-gray-200 px-6 py-4">
        <div className="flex items-center justify-between">
          {/* Event Info */}
          <div className="flex items-center space-x-6 text-sm text-gray-600">
            <div className="flex items-center space-x-2">
              <span className="font-medium text-gray-900">Start Date:</span>
              <span>{format(eventStartDate, 'MMM d, yyyy')}</span>
            </div>
            <div className="flex items-center space-x-2">
              <span className="font-medium text-gray-900">End Date:</span>
              <span>{format(eventEndDate, 'MMM d, yyyy')}</span>
            </div>
            <div className="flex items-center space-x-2">
              <span className="font-medium text-gray-900">Time Zone:</span>
              <span>{event.timezone}</span>
            </div>
            <div className="flex items-center space-x-2">
              <span className="font-medium text-gray-900">Duration:</span>
              <span>{eventDuration} day{eventDuration !== 1 ? 's' : ''}</span>
            </div>
          </div>

          {/* Controls */}
          <div className="flex items-center space-x-4">
            {/* View Buttons */}
            <div className="flex items-center space-x-1 bg-gray-100 rounded-lg p-1">
              {viewButtons.map((viewBtn) => (
                <button
                  key={viewBtn.id}
                  onClick={() => handleViewChange(viewBtn.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                    currentView === viewBtn.id
                      ? 'bg-white text-gray-900 shadow-sm'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  <span className="mr-1">{viewBtn.icon}</span>
                  {viewBtn.label}
                </button>
              ))}
            </div>

            {/* Export Menu */}
            <div className="relative">
              <Button
                size="sm"
                variant="outline"
                onClick={() => setShowExportMenu(!showExportMenu)}
              >
                📤 Export
              </Button>
              {showExportMenu && (
                <div className="absolute right-0 top-full mt-2 bg-white border border-gray-200 rounded-lg shadow-lg z-50 p-2">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-gray-700">Export Options</span>
                    <button
                      onClick={() => setShowExportMenu(false)}
                      className="text-gray-400 hover:text-gray-600"
                    >
                      ✕
                    </button>
                  </div>
                  <ExportMenu
                    event={event}
                    sessions={sessions}
                  />
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Session Count */}
        <div className="mt-2 text-sm text-gray-500">
          {sessions.length} session{sessions.length !== 1 ? 's' : ''} scheduled
        </div>
      </div>

      {/* Calendar Container */}
      <div className="flex-1 relative overflow-hidden">
        {/* Main Calendar */}
        <div className="absolute inset-0">
          <FullCalendar
            ref={calendarRef}
            plugins={[dayGridPlugin, timeGridPlugin, multiMonthPlugin, interactionPlugin, listPlugin]}
            initialView={currentView}
            headerToolbar={false} // We handle our own header
            events={calendarEvents}
            
            // Event interactions
            selectable={true}
            selectMirror={true}
            editable={true}
            eventResizableFromStart={true}
            
            // Callbacks
            select={handleDateSelect}
            eventClick={handleEventClick}
            eventChange={handleEventChange}
            viewDidMount={handleViewMount}
            
            // Timezone
            timeZone={event.timezone}
            
            // Time grid settings
            slotMinTime="07:00:00"
            slotMaxTime="22:00:00"
            slotDuration="00:30:00"
            slotLabelInterval="01:00:00"
            slotLabelFormat={{
              hour: 'numeric',
              minute: '2-digit',
              omitZeroMinute: false,
              meridiem: 'short'
            }}
            
            // Styling
            height="100%"
            eventDisplay="block"
            dayMaxEvents={false}
            
            // Date range (focus on event dates)
            validRange={{
              start: format(eventStartDate, 'yyyy-MM-dd'),
              end: format(new Date(eventEndDate.getTime() + 24 * 60 * 60 * 1000), 'yyyy-MM-dd')
            }}
            
            // Initial date
            initialDate={format(eventStartDate, 'yyyy-MM-dd')}
            
            // Custom styling
            eventClassNames="cursor-pointer hover:opacity-90 transition-opacity"
            selectConstraint={{
              start: format(eventStartDate, 'yyyy-MM-dd'),
              end: format(new Date(eventEndDate.getTime() + 24 * 60 * 60 * 1000), 'yyyy-MM-dd')
            }}
          />
        </div>

        {/* Right Time Rail (Ghost) */}
        {currentView.includes('timeGrid') && timeRailItems.length > 0 && (
          <div 
            ref={rightTimeRailRef}
            className="fc-right-rail"
            style={{ 
              height: 'calc(100% - 4rem)', // Account for header
            }}
          >
            <div className="relative pt-12"> {/* Offset for calendar header */}
              {timeRailItems.map((item, index) => (
                <div
                  key={index}
                  className="fc-right-rail-time"
                  style={{ 
                    top: `${item.top}px`,
                  }}
                >
                  {item.time}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* API Error State */}
        {apiError && (
          <div className="absolute inset-0 flex items-center justify-center bg-white bg-opacity-95 z-30">
            <div className="text-center max-w-md p-8 bg-white rounded-lg shadow-lg border border-red-200">
              <div className="text-5xl mb-4">⚠️</div>
              <h3 className="text-lg font-semibold text-red-900 mb-2">
                Schedule API not available
              </h3>
              <p className="text-red-700 mb-4">
                {apiError}
              </p>
              <p className="text-sm text-red-600">
                The calendar endpoints may not be implemented yet. Please contact your administrator.
              </p>
              <button
                onClick={() => setApiError(null)}
                className="mt-4 px-4 py-2 text-sm bg-red-100 text-red-700 rounded-md hover:bg-red-200 transition-colors"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {/* Loading Overlay */}
        {(isCreating || isUpdating) && (
          <div className="absolute inset-0 flex items-center justify-center bg-white bg-opacity-75 z-25">
            <div className="text-center">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
              <p className="mt-2 text-sm text-gray-600">
                {isCreating ? 'Creating session...' : 'Updating session...'}
              </p>
            </div>
          </div>
        )}

        {/* Empty State */}
        {sessions.length === 0 && !apiError && !loading && (
          <div className="absolute inset-0 flex items-center justify-center bg-white bg-opacity-90 z-20">
            <div className="text-center max-w-md">
              <div className="text-6xl mb-4">📅</div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                No sessions scheduled
              </h3>
              <p className="text-gray-600 mb-6">
                Click and drag on the calendar to create your first session, or use the session editor modal.
              </p>
              <div className="text-sm text-gray-500">
                💡 Tip: You can drag sessions to reschedule them and resize to adjust duration
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Calendar Instructions (Bottom) */}
      <div className="border-t border-gray-200 px-6 py-3 bg-gray-50">
        <div className="flex items-center justify-between text-xs text-gray-500">
          <div className="flex items-center space-x-4">
            <span>🖱️ Click & drag to create sessions</span>
            <span>✏️ Click sessions to edit</span>
            <span>🔄 Drag sessions to reschedule</span>
            <span>↔️ Resize sessions to adjust duration</span>
          </div>
          <div className="text-gray-400">
            Timezone: {event.timezone}
          </div>
        </div>
      </div>
    </div>
  );
}