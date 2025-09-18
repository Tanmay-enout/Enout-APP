'use client';

import { useState, useEffect } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Plus, Edit, Trash2, ChevronDown } from 'lucide-react';
import clsx from 'clsx';
import Button from '../../lib/ui/Button';
import Modal from '../../lib/ui/Modal';
import Input from '../../lib/ui/Input';
import Textarea from '../../lib/ui/Textarea';
import Select from '../../lib/ui/Select';
import Badge from '../../lib/ui/Badge';
import { Event } from '../../lib/types';
import { api } from '../../lib/api';
import { toast } from 'react-hot-toast';
import { computeStatus, statusClasses } from '../../features/schedule/utils';

interface SidebarEventsProps {
  events: Event[];
  selectedEvent: Event | null;
  loading?: boolean;
  onEventsChange: () => void;
  onEventSelect?: (event: Event) => void;
}

const TIMEZONE_OPTIONS = [
  { value: 'UTC', label: 'UTC' },
  { value: 'America/New_York', label: 'America/New_York' },
  { value: 'America/Chicago', label: 'America/Chicago' },
  { value: 'America/Denver', label: 'America/Denver' },
  { value: 'America/Los_Angeles', label: 'America/Los_Angeles' },
  { value: 'Europe/London', label: 'Europe/London' },
  { value: 'Europe/Paris', label: 'Europe/Paris' },
  { value: 'Asia/Tokyo', label: 'Asia/Tokyo' },
  { value: 'Asia/Shanghai', label: 'Asia/Shanghai' },
  { value: 'Australia/Sydney', label: 'Australia/Sydney' },
];

export default function SidebarEvents({
  events,
  selectedEvent,
  loading = false,
  onEventsChange,
  onEventSelect,
}: SidebarEventsProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [expandedEvent, setExpandedEvent] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createLoading, setCreateLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [createForm, setCreateForm] = useState({
    name: '',
    description: '',
    startDate: '',
    endDate: '',
    timezone: 'UTC',
  });

  useEffect(() => {
    // Initialize form with default times
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 9, 0);
    const end = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 2, 17, 0);
    
    setCreateForm(prev => ({
      ...prev,
      startDate: start.toISOString().slice(0, 16),
      endDate: end.toISOString().slice(0, 16),
    }));
  }, []);

  // Filter events based on search query
  const filteredEvents = events.filter(event =>
    event.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    event.description?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleEventClick = (event: Event) => {
    if (onEventSelect) {
      onEventSelect(event);
    } else {
      const params = new URLSearchParams(searchParams.toString());
      params.set('eventId', event.id);
      router.push(`/guests?${params.toString()}`, { scroll: false });
    }
    setExpandedEvent(expandedEvent === event.id ? null : event.id);
  };

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createForm.name.trim()) {
      toast.error('Event name is required');
      return;
    }

    setCreateLoading(true);
    try {
      console.log('Creating event with data:', createForm);
      const result = await api.events.create({
        ...createForm,
        startDate: new Date(createForm.startDate).toISOString(),
        endDate: new Date(createForm.endDate).toISOString(),
      });
      console.log('Event created successfully:', result);
      toast.success('Event created successfully');
      setShowCreateModal(false);
      setCreateForm({
        name: '',
        description: '',
        startDate: '',
        endDate: '',
        timezone: 'UTC',
      });
      console.log('Calling onEventsChange to refresh events list...');
      onEventsChange(); // Optimistically refresh events list
    } catch (error: any) {
      console.error('Failed to create event:', error);
      if (error.message?.includes('404') || error.message?.includes('not found')) {
        toast.error('Events API not available. Please contact your administrator.');
      } else {
        toast.error(error.message || 'Failed to create event');
      }
    } finally {
      setCreateLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="w-80 bg-white border-r border-gray-200 flex flex-col">
        <div className="p-4 border-b border-gray-200">
          <div className="animate-pulse">
            <div className="h-6 bg-gray-200 rounded w-3/4 mb-2"></div>
            <div className="h-4 bg-gray-200 rounded w-1/2"></div>
          </div>
        </div>
        <div className="flex-1 p-4 space-y-3">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="animate-pulse">
              <div className="h-16 bg-gray-200 rounded"></div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="h-full bg-white flex flex-col" data-testid="event-sidebar">
      {/* Header */}
      <div className="p-4 border-b border-gray-200">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-900">My Events</h2>
          <Button size="sm" variant="secondary" onClick={() => setShowCreateModal(true)}>
            Add new
          </Button>
        </div>
        
        {/* Search Input */}
        <div className="mb-3">
          <Input
            placeholder="Search events..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full"
          />
        </div>
        
        <p className="text-sm text-gray-500">
          {filteredEvents.length} event{filteredEvents.length !== 1 ? 's' : ''} total
        </p>
      </div>

      {/* Inline Create Modal */}
      {showCreateModal && (
        <div className="border-b border-gray-200 bg-gray-50 p-4">
          <form onSubmit={handleCreateEvent} className="space-y-3">
            <Input
              placeholder="Event name"
              value={createForm.name}
              onChange={(e) => setCreateForm(prev => ({ ...prev, name: e.target.value }))}
              required
            />
            <Textarea
              placeholder="Event description (optional)"
              value={createForm.description}
              onChange={(e) => setCreateForm(prev => ({ ...prev, description: e.target.value }))}
              rows={2}
            />
            <div className="grid grid-cols-2 gap-2">
              <Input
                type="datetime-local"
                value={createForm.startDate}
                onChange={(e) => setCreateForm(prev => ({ ...prev, startDate: e.target.value }))}
                required
              />
              <Input
                type="datetime-local"
                value={createForm.endDate}
                onChange={(e) => setCreateForm(prev => ({ ...prev, endDate: e.target.value }))}
                required
              />
            </div>
            <Select
              value={createForm.timezone}
              onChange={(e) => setCreateForm(prev => ({ ...prev, timezone: e.target.value }))}
              options={TIMEZONE_OPTIONS}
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
        {filteredEvents.length === 0 ? (
          <div className="p-6 text-center">
            <div className="text-gray-400 text-4xl mb-3">📅</div>
            <h3 className="text-sm font-medium text-gray-900 mb-1">
              {searchQuery ? 'No events match your search' : 'No events yet'}
            </h3>
            <p className="text-sm text-gray-500 mb-4">
              {searchQuery ? 'Try a different search term' : 'Create your first event to get started'}
            </p>
            {!searchQuery && (
              <Button size="sm" onClick={() => setShowCreateModal(true)}>
                Create Event
              </Button>
            )}
          </div>
        ) : (
          <div className="p-2">
            {filteredEvents.map((event) => {
              const status = computeStatus(event);
              const isSelected = selectedEvent?.id === event.id;
              const isExpanded = expandedEvent === event.id;

              return (
                <div
                  key={event.id}
                  data-testid="event-item"
                  className={`
                    mb-2 p-3 rounded-lg border cursor-pointer transition-all
                    ${isSelected 
                      ? 'border-blue-300 bg-blue-50 shadow-sm' 
                      : 'border-gray-200 hover:border-gray-300 hover:shadow-sm'
                    }
                  `}
                  onClick={() => handleEventClick(event)}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <h3 className="text-sm font-medium text-gray-900 truncate">
                        {event.name}
                      </h3>
                      <p className="text-xs text-gray-500 mt-1">
                        {new Date(event.startDate).toLocaleDateString()} - {new Date(event.endDate).toLocaleDateString()}
                      </p>
                      <div className="mt-2">
                        <Badge className={clsx(
                          'px-2 py-1 rounded-full text-xs font-medium',
                          status === 'In Progress' && 'bg-amber-100 text-amber-800',
                          status === 'Complete' && 'bg-green-100 text-green-800',
                          status === 'Pending' && 'bg-slate-100 text-slate-800'
                        )}>
                          {status}
                        </Badge>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
