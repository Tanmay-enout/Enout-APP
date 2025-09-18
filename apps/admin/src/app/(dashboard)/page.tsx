'use client';

import { useState, useEffect } from 'react';
import { useSearchParams, useRouter, usePathname } from 'next/navigation';
import { Event } from '../../lib/types';
import { api } from '../../lib/api';
import { toast } from 'react-hot-toast';
import { Menu, X, Calendar, Users, Megaphone, Building } from 'lucide-react';
import clsx from 'clsx';

// Components
import SidebarEvents from '../../components/layout/SidebarEvents';
import EventHeader from '../../components/event/EventHeader';
import TimelineStrip from '../../components/event/TimelineStrip';
import ScheduleCalendar from '../../components/schedule/ScheduleCalendar';

export default function DashboardPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const eventId = searchParams.get('eventId');
  
  const [events, setEvents] = useState<Event[]>([]);
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [loading, setLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Load events on mount
  useEffect(() => {
    loadEvents();
  }, []);

  // Handle event selection
  useEffect(() => {
    if (events.length > 0) {
      if (eventId) {
        const event = events.find(e => e.id === eventId);
        if (event) {
          setSelectedEvent(event);
        } else {
          // Event not found, redirect to first event
          const firstEvent = events[0];
          const params = new URLSearchParams(searchParams.toString());
          params.set('eventId', firstEvent.id);
          router.replace(`/?${params.toString()}`);
          setSelectedEvent(firstEvent);
        }
      } else {
        // No eventId in URL, auto-select first event
        const firstEvent = events[0];
        const params = new URLSearchParams(searchParams.toString());
        params.set('eventId', firstEvent.id);
        router.replace(`/?${params.toString()}`);
        setSelectedEvent(firstEvent);
      }
    } else {
      setSelectedEvent(null);
    }
  }, [eventId, events, searchParams, router]);

  const loadEvents = async () => {
    try {
      setLoading(true);
      const data = await api.events.list();
      setEvents(data);
    } catch (error: any) {
      toast.error(error.message || 'Failed to load events');
    } finally {
      setLoading(false);
    }
  };

  const handleEventSelect = (event: Event) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set('eventId', event.id);
    router.push(`/?${params.toString()}`);
    setSelectedEvent(event);
    setSidebarOpen(false); // Close sidebar on mobile
  };

  // Get current tab from URL path
  const currentTab = pathname === '/' ? 'schedule' : pathname.split('/')[1] || 'schedule';

  const tabs = [
    {
      id: 'schedule',
      label: 'Schedule',
      href: '/',
      icon: Calendar,
      active: currentTab === '' || currentTab === 'schedule',
    },
    {
      id: 'guests',
      label: 'Guest List',
      href: '/guests',
      icon: Users,
      active: currentTab === 'guests',
    },
    {
      id: 'broadcast',
      label: 'Broadcast Messages',
      href: '/broadcast',
      icon: Megaphone,
      active: currentTab === 'broadcast',
    },
    {
      id: 'rooms',
      label: 'Rooming Plan',
      href: '/rooms',
      icon: Building,
      active: currentTab === 'rooms',
    },
  ];

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-2 text-gray-600">Loading events...</p>
        </div>
      </div>
    );
  }


  return (
    <div className="min-h-screen bg-gray-50">
      {/* Mobile sidebar overlay - only for <1280px */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 z-40 bg-black bg-opacity-50 xl:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Responsive Layout: Two-pane shell for ≥1280px, single column for <1280px */}
      <div className="xl:flex xl:min-h-screen">
        {/* Left Sidebar - ≥1280px: sticky, <1280px: drawer */}
        <div className={clsx(
          'fixed inset-y-0 left-0 z-50 w-[280px] bg-white border-r border-gray-200 shadow-lg transform transition-transform duration-300 ease-in-out xl:translate-x-0 xl:static xl:inset-0 xl:shadow-none',
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        )}>
          <div className="flex items-center justify-between p-4 border-b border-gray-200 xl:hidden">
            <h2 className="text-lg font-semibold text-gray-900">My Events</h2>
            <button
              onClick={() => setSidebarOpen(false)}
              className="p-2 rounded-md text-gray-400 hover:text-gray-600 hover:bg-gray-100"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          
          <SidebarEvents
            events={events}
            selectedEvent={selectedEvent}
            loading={loading}
            onEventsChange={loadEvents}
            onEventSelect={handleEventSelect}
          />
        </div>

        {/* Right Content - ≥1280px: centered with max-width, <1280px: full width */}
        <div className="xl:flex-1 xl:max-w-[1600px] xl:mx-auto xl:px-6">
          {/* Mobile header - only for <1280px */}
          <div className="xl:hidden bg-white border-b border-gray-200 px-4 py-3">
            <div className="flex items-center justify-between">
              <button
                onClick={() => setSidebarOpen(true)}
                className="p-2 rounded-md text-gray-400 hover:text-gray-600 hover:bg-gray-100"
              >
                <Menu className="h-5 w-5" />
              </button>
              <h1 className="text-lg font-semibold text-gray-900">Enout Admin</h1>
              <div className="w-9" /> {/* Spacer */}
            </div>
          </div>

          {selectedEvent ? (
            <div className="flex flex-col min-h-[70vh]">
              {/* Event Header - Responsive layout */}
              <div className="bg-white border-b border-gray-200">
                {/* Desktop/Tablet: Full header with tabs below */}
                <div className="hidden md:block">
                  <div className="px-6 py-6">
                    <h1 className="text-3xl font-bold text-gray-900">{selectedEvent.name}</h1>
                    {selectedEvent.description && (
                      <p className="mt-2 text-gray-600">{selectedEvent.description}</p>
                    )}
                  </div>
                  
                  {/* Navigation Tabs - Desktop: single row, Tablet: scrollable */}
                  <div className="px-6 pb-4">
                    <nav className="flex space-x-2 overflow-x-auto">
                      {tabs.map((tab) => {
                        const Icon = tab.icon;
                        const isActive = tab.active;
                        return (
                          <button
                            key={tab.id}
                            data-testid={`${tab.id}-tab`}
                            onClick={() => {
                              const url = tab.id === 'schedule' 
                                ? `/?eventId=${selectedEvent.id}` 
                                : `${tab.href}?eventId=${selectedEvent.id}`;
                              router.push(url);
                            }}
                            className={clsx(
                              'flex items-center space-x-3 px-6 py-3 rounded-xl font-semibold text-base transition-all duration-200 whitespace-nowrap',
                              isActive
                                ? 'bg-orange-500 text-white shadow-lg shadow-orange-500/25'
                                : 'bg-gray-100 text-gray-700 hover:bg-gray-200 hover:text-gray-900'
                            )}
                          >
                            <Icon className="h-5 w-5" />
                            <span>{tab.label}</span>
                          </button>
                        );
                      })}
                    </nav>
                  </div>
                </div>

                {/* Mobile: Sticky top bar with event title and scrollable tabs */}
                <div className="md:hidden">
                  <div className="sticky top-0 z-30 bg-white border-b border-gray-200">
                    <div className="px-4 py-3">
                      <h1 className="text-lg font-semibold text-gray-900 truncate">{selectedEvent.name}</h1>
                    </div>
                    
                    {/* Mobile Navigation Tabs - scrollable chips */}
                    <div className="px-4 pb-3">
                      <nav className="flex space-x-2 overflow-x-auto">
                        {tabs.map((tab) => {
                          const Icon = tab.icon;
                          const isActive = tab.active;
                          return (
                            <button
                              key={tab.id}
                              onClick={() => {
                                const url = tab.id === 'schedule' 
                                  ? `/?eventId=${selectedEvent.id}` 
                                  : `${tab.href}?eventId=${selectedEvent.id}`;
                                router.push(url);
                              }}
                              className={clsx(
                                'flex items-center space-x-2 px-4 py-2 rounded-full font-medium text-sm transition-all duration-200 whitespace-nowrap',
                                isActive
                                  ? 'bg-orange-500 text-white shadow-md'
                                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                              )}
                            >
                              <Icon className="h-4 w-4" />
                              <span>{tab.label}</span>
                            </button>
                          );
                        })}
                      </nav>
                    </div>
                  </div>
                </div>
              </div>

              {/* Timeline Strip */}
              <TimelineStrip event={selectedEvent} />

              {/* Tab Content */}
              <div className="flex-1 overflow-auto">
                {currentTab === '' || currentTab === 'schedule' ? (
                  <ScheduleCalendar 
                    eventId={selectedEvent.id} 
                    eventTimezone={selectedEvent.timezone}
                  />
                ) : (
                  <div className="flex items-center justify-center h-full">
                    <div className="text-center">
                      <div className="text-gray-400 text-6xl mb-4">
                        {currentTab === 'guests' && '👥'}
                        {currentTab === 'broadcast' && '📢'}
                        {currentTab === 'rooms' && '🏨'}
                      </div>
                      <h3 className="text-lg font-medium text-gray-900 mb-1">
                        {currentTab === 'guests' && 'Guest List'}
                        {currentTab === 'broadcast' && 'Broadcast Messages'}
                        {currentTab === 'rooms' && 'Rooming Plan'}
                      </h3>
                      <p className="text-gray-500">
                        This feature is available on the dedicated {currentTab} page.
                      </p>
                      <button
                        onClick={() => {
                          const url = currentTab === 'guests' ? '/guests' : 
                                     currentTab === 'broadcast' ? '/broadcast' : '/rooms';
                          router.push(`${url}?eventId=${selectedEvent.id}`);
                        }}
                        className="mt-4 px-4 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition-colors"
                      >
                        Go to {currentTab === 'guests' ? 'Guest List' : 
                               currentTab === 'broadcast' ? 'Broadcast' : 'Rooms'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-center min-h-[70vh]">
              <div className="text-center">
                <div className="text-gray-400 text-6xl mb-4">📅</div>
                <h3 className="text-lg font-medium text-gray-900 mb-1">No event selected</h3>
                <p className="text-gray-500">Please select an event from the sidebar to view its schedule</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
