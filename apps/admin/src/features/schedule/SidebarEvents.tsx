'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { format } from 'date-fns';
import clsx from 'clsx';
import Button from '../../lib/ui/Button';
import Input from '../../lib/ui/Input';
import Select from '../../lib/ui/Select';
import { Event, CreateEventData } from '../../lib/types';
import { api } from '../../lib/api';
import { toast } from '../../lib/use-toast';
import { computeStatus, statusClasses } from './utils';

interface SidebarEventsProps {
  events: Event[];
  selectedEvent: Event | null;
  loading?: boolean;
  onEventsChange: () => void;
}

const TIMEZONE_OPTIONS = [
  { value: 'UTC', label: 'UTC' },
  { value: 'America/New_York', label: 'Eastern Time' },
  { value: 'America/Chicago', label: 'Central Time' },
  { value: 'America/Denver', label: 'Mountain Time' },
  { value: 'America/Los_Angeles', label: 'Pacific Time' },
  { value: 'Europe/London', label: 'London' },
  { value: 'Europe/Paris', label: 'Paris' },
  { value: 'Asia/Tokyo', label: 'Tokyo' },
];

export default function SidebarEvents({
  events,
  selectedEvent,
  loading = false,
  onEventsChange,
}: SidebarEventsProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [expandedEvent, setExpandedEvent] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createLoading, setCreateLoading] = useState(false);
  const [createForm, setCreateForm] = useState<CreateEventData>({
    name: '',
    description: '',
    startDate: '',
    endDate: '',
    timezone: 'UTC',
  });

  // Initialize form with default times
  useEffect(() => {
    const now = new Date();
    const nextHour = new Date(now.getFullYear(), now.getMonth(), now.getDate(), now.getHours() + 1, 0);
    const endTime = new Date(nextHour.getTime() + 2 * 60 * 60 * 1000); // 2 hours later

    setCreateForm(prev => ({
      ...prev,
      startDate: nextHour.toISOString().slice(0, 16),
      endDate: endTime.toISOString().slice(0, 16),
    }));
  }, []);

  const handleEventClick = (event: Event) => {
    // Update URL with eventId
    const params = new URLSearchParams(searchParams.toString());
    params.set('eventId', event.id);
    router.push(`/schedule?${params.toString()}`, { scroll: false });
    
    // Toggle expansion
    setExpandedEvent(expandedEvent === event.id ? null : event.id);
  };

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!createForm.name.trim()) {
      toast('Event name is required');
      return;
    }

    if (!createForm.startDate || !createForm.endDate) {
      toast('Start and end dates are required');
      return;
    }

    if (new Date(createForm.startDate) >= new Date(createForm.endDate)) {
      toast('End date must be after start date');
      return;
    }

    setCreateLoading(true);
    try {
      await api.events.create({
        ...createForm,
        startDate: new Date(createForm.startDate).toISOString(),
        endDate: new Date(createForm.endDate).toISOString(),
      });
      
      toast('Event created successfully');
      setShowCreateModal(false);
      setCreateForm({
        name: '',
        description: '',
        startDate: createForm.startDate, // Keep the time for next event
        endDate: createForm.endDate,
        timezone: createForm.timezone,
      });
      // Optimistically refresh events list
      onEventsChange();
    } catch (error: any) {
      // Show user-friendly error messages
      if (error.message?.includes('404') || error.message?.includes('not found')) {
        toast('Events API not available. Please contact your administrator.');
      } else {
        toast(error.message || 'Failed to create event');
      }
    } finally {
      setCreateLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="w-80 bg-white border-r border-gray-200 p-4">
        <div className="animate-pulse space-y-4">
          <div className="h-10 bg-gray-200 rounded"></div>
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-20 bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-80 bg-white border-r border-gray-200 flex flex-col">
      {/* Header */}
      <div className="p-4 border-b border-gray-200">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-900">My Events</h2>
          <Button size="sm" onClick={() => setShowCreateModal(true)}>
            Add new
          </Button>
        </div>
        <p className="text-sm text-gray-500">
          {events.length} event{events.length !== 1 ? 's' : ''} total
        </p>
      </div>

      {/* Inline Create Modal */}
      {showCreateModal && (
        <div className="border-b border-gray-200 bg-gray-50 p-4">
          <form onSubmit={handleCreateEvent} className="space-y-3">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-medium text-gray-900">Create New Event</h3>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="text-gray-400 hover:text-gray-600"
                disabled={createLoading}
              >
                ✕
              </button>
            </div>
            
            <Input
              placeholder="Event name"
              value={createForm.name}
              onChange={(e) => setCreateForm(prev => ({ ...prev, name: e.target.value }))}
              disabled={createLoading}
              required
            />
            
            <div className="grid grid-cols-2 gap-2">
              <Input
                type="datetime-local"
                value={createForm.startDate}
                onChange={(e) => setCreateForm(prev => ({ ...prev, startDate: e.target.value }))}
                disabled={createLoading}
                required
              />
              <Input
                type="datetime-local"
                value={createForm.endDate}
                onChange={(e) => setCreateForm(prev => ({ ...prev, endDate: e.target.value }))}
                disabled={createLoading}
                required
              />
            </div>
            
            <Select
              value={createForm.timezone}
              onChange={(e) => setCreateForm(prev => ({ ...prev, timezone: e.target.value }))}
              options={TIMEZONE_OPTIONS}
              disabled={createLoading}
            />
            
            <div className="flex space-x-2 pt-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setShowCreateModal(false)}
                disabled={createLoading}
                className="flex-1"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                size="sm"
                loading={createLoading}
                disabled={!createForm.name.trim() || createLoading}
                className="flex-1"
              >
                {createLoading ? 'Creating...' : 'Create'}
              </Button>
            </div>
          </form>
        </div>
      )}

      {/* Events List */}
      <div className="flex-1 overflow-y-auto">
        {events.length === 0 ? (
          <div className="p-6 text-center">
            <div className="text-gray-400 text-4xl mb-3">📅</div>
            <h3 className="text-sm font-medium text-gray-900 mb-1">No events yet</h3>
            <p className="text-sm text-gray-500 mb-4">
              Create your first event to get started
            </p>
            <Button size="sm" onClick={() => setShowCreateModal(true)}>
              Create Event
            </Button>
          </div>
        ) : (
          <div className="p-2">
            {events.map((event) => {
              const status = computeStatus(event);
              const isSelected = selectedEvent?.id === event.id;
              const isExpanded = expandedEvent === event.id;

              return (
                <div
                  key={event.id}
                  className={clsx(
                    'mb-2 rounded-lg border transition-all cursor-pointer',
                    isSelected
                      ? 'border-blue-500 bg-blue-50 shadow-sm'
                      : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                  )}
                  onClick={() => handleEventClick(event)}
                >
                  <div className="p-3">
                    {/* Event Header */}
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex-1 min-w-0">
                        <h3 className={clsx(
                          'font-medium truncate',
                          isSelected ? 'text-blue-900' : 'text-gray-900'
                        )}>
                          {event.name}
                        </h3>
                        <div className="flex items-center mt-1">
                          <span className={clsx(
                            'inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium',
                            statusClasses[status]
                          )}>
                            {status}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Event Dates */}
                    <div className="text-xs text-gray-500 space-y-1">
                      <div className="flex items-center">
                        <span className="w-12">Start:</span>
                        <span>{format(new Date(event.startDate), 'MMM dd, yyyy HH:mm')}</span>
                      </div>
                      <div className="flex items-center">
                        <span className="w-12">End:</span>
                        <span>{format(new Date(event.endDate), 'MMM dd, yyyy HH:mm')}</span>
                      </div>
                      <div className="flex items-center">
                        <span className="w-12">Zone:</span>
                        <span>{event.timezone}</span>
                      </div>
                    </div>

                    {/* Expanded Details */}
                    {isExpanded && event.description && (
                      <div className="mt-3 pt-3 border-t border-gray-200">
                        <p className="text-sm text-gray-600">{event.description}</p>
                      </div>
                    )}

                    {/* Selection Indicator */}
                    {isSelected && (
                      <div className="mt-3 pt-3 border-t border-blue-200">
                        <div className="flex items-center text-xs text-blue-600">
                          <div className="w-2 h-2 bg-blue-500 rounded-full mr-2"></div>
                          Currently managing this event
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Footer Stats */}
      {events.length > 0 && (
        <div className="p-4 border-t border-gray-200 bg-gray-50">
          <div className="grid grid-cols-3 gap-2 text-center">
            <div>
              <div className="text-sm font-medium text-gray-900">
                {events.filter(e => computeStatus(e) === 'Pending').length}
              </div>
              <div className="text-xs text-gray-500">Pending</div>
            </div>
            <div>
              <div className="text-sm font-medium text-yellow-600">
                {events.filter(e => computeStatus(e) === 'In Progress').length}
              </div>
              <div className="text-xs text-gray-500">Active</div>
            </div>
            <div>
              <div className="text-sm font-medium text-green-600">
                {events.filter(e => computeStatus(e) === 'Complete').length}
              </div>
              <div className="text-xs text-gray-500">Complete</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
