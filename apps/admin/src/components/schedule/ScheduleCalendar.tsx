'use client';

import { useState, useEffect, useRef } from 'react';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';
import { format } from 'date-fns';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import clsx from 'clsx';
import Button from '../../lib/ui/Button';
import QuickAddModal, { SessionData } from './QuickAddModal';
import { getSessions, createSession } from '../../lib/sessionApi';
import { toast } from 'react-hot-toast';

interface ScheduleCalendarProps {
  eventId: string;
  eventTimezone?: string;
}

type ViewMode = 'week' | 'month';

export default function ScheduleCalendar({ eventId, eventTimezone = 'UTC' }: ScheduleCalendarProps) {
  const calendarRef = useRef<FullCalendar>(null);
  const [viewMode, setViewMode] = useState<ViewMode>('week');
  const [sessions, setSessions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [modalData, setModalData] = useState<{
    defaultStart?: string;
    defaultEnd?: string;
  }>({});

  // Load sessions on mount and when eventId changes
  useEffect(() => {
    loadSessions();
  }, [eventId]);

  const loadSessions = async () => {
    try {
      setLoading(true);
      const data = await getSessions(eventId);
      setSessions(data);
    } catch (error: any) {
      toast.error('Failed to load sessions');
      console.error('Error loading sessions:', error);
    } finally {
      setLoading(false);
    }
  };

  // Handle view change
  const handleViewChange = (newView: ViewMode) => {
    setViewMode(newView);
    if (calendarRef.current) {
      const calendar = calendarRef.current.getApi();
      calendar.changeView(newView === 'week' ? 'timeGridWeek' : 'dayGridMonth');
    }
  };

  // Handle date navigation
  const navigateDate = (direction: 'prev' | 'next') => {
    if (calendarRef.current) {
      const calendar = calendarRef.current.getApi();
      if (direction === 'prev') {
        calendar.prev();
      } else {
        calendar.next();
      }
    }
  };

  // Go to today
  const goToToday = () => {
    if (calendarRef.current) {
      const calendar = calendarRef.current.getApi();
      calendar.today();
    }
  };

  // Handle date select (Week view: drag/select time range)
  const handleDateSelect = (selectInfo: any) => {
    setModalData({
      defaultStart: selectInfo.startStr,
      defaultEnd: selectInfo.endStr
    });
    setShowModal(true);
  };

  // Handle date click (Month view: click date cell)
  const handleDateClick = (clickInfo: any) => {
    if (viewMode === 'month') {
      const clickedDate = new Date(clickInfo.date);
      const startTime = new Date(clickedDate);
      startTime.setHours(10, 0, 0, 0); // 10:00 AM
      
      const endTime = new Date(clickedDate);
      endTime.setHours(11, 0, 0, 0); // 11:00 AM
      
      setModalData({
        defaultStart: startTime.toISOString(),
        defaultEnd: endTime.toISOString()
      });
      setShowModal(true);
    }
  };

  // Handle event drop (move session)
  const handleEventDrop = (dropInfo: any) => {
    const { event } = dropInfo;
    setSessions(prev => prev.map(session => 
      session.id === event.id 
        ? { ...session, start: event.startStr, end: event.endStr }
        : session
    ));
    toast.success('Session moved successfully');
  };

  // Handle event resize (change duration)
  const handleEventResize = (resizeInfo: any) => {
    const { event } = resizeInfo;
    setSessions(prev => prev.map(session => 
      session.id === event.id 
        ? { ...session, start: event.startStr, end: event.endStr }
        : session
    ));
    toast.success('Session duration updated');
  };

  // Handle event click (edit session)
  const handleEventClick = (clickInfo: any) => {
    const { event } = clickInfo;
    setModalData({
      defaultStart: event.startStr,
      defaultEnd: event.endStr
    });
    setShowModal(true);
  };

  // Handle session save
  const handleSaveSession = async (sessionData: SessionData) => {
    try {
      const newSession = await createSession(eventId, sessionData);
      setSessions(prev => [...prev, newSession]);
      toast.success('Session created successfully');
    } catch (error: any) {
      toast.error('Failed to create session');
      throw error;
    }
  };

  // Get current date range for display
  const getCurrentDateRange = () => {
    if (calendarRef.current) {
      const calendar = calendarRef.current.getApi();
      const view = calendar.view;
      const start = view.activeStart;
      const end = view.activeEnd;
      
      if (viewMode === 'week') {
        return `${format(start, 'MMM d')} - ${format(end, 'MMM d, yyyy')}`;
      } else {
        return format(start, 'MMMM yyyy');
      }
    }
    return '';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-2"></div>
          <p className="text-gray-600">Loading calendar...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-white">
      {/* Calendar Header - Responsive toolbar */}
      <div className="border-b border-gray-200">
        {/* Desktop/Tablet: Single row toolbar */}
        <div className="hidden md:flex items-center justify-between p-4">
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              <button
                onClick={() => navigateDate('prev')}
                className="p-2 rounded-md text-gray-400 hover:text-gray-600 hover:bg-gray-100"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                onClick={() => navigateDate('next')}
                className="p-2 rounded-md text-gray-400 hover:text-gray-600 hover:bg-gray-100"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
              <Button
                variant="outline"
                size="sm"
                onClick={goToToday}
                className="ml-2"
              >
                Today
              </Button>
            </div>
            
            <h2 className="text-lg font-semibold text-gray-900">
              {getCurrentDateRange()}
            </h2>
          </div>

          <div className="flex items-center space-x-2">
            {/* View Mode Buttons */}
            <div className="flex bg-gray-100 rounded-lg p-1">
              <button
                onClick={() => handleViewChange('week')}
                className={clsx(
                  'px-3 py-1 rounded-md text-sm font-medium transition-colors',
                  viewMode === 'week' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-600 hover:text-gray-900'
                )}
              >
                Week
              </button>
              <button
                onClick={() => handleViewChange('month')}
                className={clsx(
                  'px-3 py-1 rounded-md text-sm font-medium transition-colors',
                  viewMode === 'month' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-600 hover:text-gray-900'
                )}
              >
                Month
              </button>
            </div>
            
            <div className="text-sm text-gray-500">
              {eventTimezone}
            </div>
          </div>
        </div>

        {/* Mobile: Stacked toolbar */}
        <div className="md:hidden p-4 space-y-3">
          {/* Top row: Navigation and timezone */}
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <button
                onClick={() => navigateDate('prev')}
                className="p-2 rounded-md text-gray-400 hover:text-gray-600 hover:bg-gray-100"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                onClick={() => navigateDate('next')}
                className="p-2 rounded-md text-gray-400 hover:text-gray-600 hover:bg-gray-100"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
              <Button
                variant="outline"
                size="sm"
                onClick={goToToday}
                className="ml-2"
              >
                Today
              </Button>
            </div>
            
            <div className="text-sm text-gray-500">
              {eventTimezone}
            </div>
          </div>

          {/* Bottom row: Date and view modes */}
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-gray-900">
              {getCurrentDateRange()}
            </h2>
            
            {/* Mobile View Mode Buttons */}
            <div className="flex bg-gray-100 rounded-lg p-1">
              <button
                onClick={() => handleViewChange('week')}
                className={clsx(
                  'px-2 py-1 rounded-md text-xs font-medium transition-colors',
                  viewMode === 'week' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-600 hover:text-gray-900'
                )}
              >
                Week
              </button>
              <button
                onClick={() => handleViewChange('month')}
                className={clsx(
                  'px-2 py-1 rounded-md text-xs font-medium transition-colors',
                  viewMode === 'month' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-600 hover:text-gray-900'
                )}
              >
                Month
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* FullCalendar */}
      <div className="flex-1 overflow-auto min-h-[70vh]">
        <FullCalendar
          ref={calendarRef}
          plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
          initialView="timeGridWeek"
          headerToolbar={false}
          height="auto"
          events={sessions}
          selectable={true}
          selectMirror={true}
          allDaySlot={false}
          slotDuration="00:30:00"
          nowIndicator={true}
          editable={true}
          droppable={true}
          select={handleDateSelect}
          dateClick={handleDateClick}
          eventDrop={handleEventDrop}
          eventResize={handleEventResize}
          eventClick={handleEventClick}
          slotMinTime="07:00:00"
          slotMaxTime="19:00:00"
          slotLabelInterval="01:00:00"
          weekends={true}
          eventDisplay="block"
          eventTimeFormat={{
            hour: 'numeric',
            minute: '2-digit',
            hour12: true
          }}
          slotLabelFormat={{
            hour: 'numeric',
            minute: '2-digit',
            hour12: true
          }}
          // Ensure no text truncation
          dayMaxEventRows={false}
          moreLinkClick="popover"
          eventContent={(eventInfo) => (
            <div className="p-1 text-xs">
              <div className="font-medium break-words">{eventInfo.event.title}</div>
              {eventInfo.event.extendedProps.location && (
                <div className="text-gray-600 break-words">{eventInfo.event.extendedProps.location}</div>
              )}
            </div>
          )}
          // Timezone handling
          timeZone={eventTimezone}
          // Mobile-specific settings
          dayHeaderFormat={viewMode === 'month' ? { weekday: 'short' } : { weekday: 'long' }}
        />
      </div>

      {/* Quick Add Modal */}
      <QuickAddModal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        onSave={handleSaveSession}
        defaultStart={modalData.defaultStart}
        defaultEnd={modalData.defaultEnd}
        timezone={eventTimezone}
      />
    </div>
  );
}