'use client';

import { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'next/navigation';
import { Plus, Upload, Download, Menu, X } from 'lucide-react';
import clsx from 'clsx';
import { toast } from 'react-hot-toast';
import { Event } from '../../lib/types';
import { api } from '../../lib/api';
import { listGuests, createGuest, updateGuest, deleteGuests, sendInvite, resendInvite, getGuestStats } from '../../lib/guestApi';
import { exportGuestsToCSV } from '../../lib/csvGuests';
import { Guest, GuestFilters as GuestFiltersType, GuestStats as GuestStatsType, CreateGuestData, UpdateGuestData } from '../../lib/guestTypes';

// Components
import SidebarEvents from '../../components/layout/SidebarEvents';
import EventHeader from '../../components/event/EventHeader';
import GuestStats from '../../components/guests/GuestStats';
import GuestFilters from '../../components/guests/GuestFilters';
import GuestListTable from '../../components/guests/GuestListTable';
import AddEditGuestModal from '../../components/guests/AddEditGuestModal';
import CsvImportModal from '../../components/guests/CsvImportModal';
import Button from '../../lib/ui/Button';

export default function GuestsPage() {
  const searchParams = useSearchParams();
  const eventId = searchParams.get('eventId');

  const [events, setEvents] = useState<Event[]>([]);
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [guests, setGuests] = useState<Guest[]>([]);
  const [loading, setLoading] = useState(true);
  const [guestsLoading, setGuestsLoading] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  
  const [filters, setFilters] = useState<GuestFiltersType>({
    search: '',
    status: [],
    tags: [],
    rsvp: [],
    company: '',
  });

  const [showGuestModal, setShowGuestModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [editingGuest, setEditingGuest] = useState<Guest | null>(null);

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
          window.history.replaceState({}, '', `/guests?${params.toString()}`);
          setSelectedEvent(firstEvent);
        }
      } else {
        // No eventId in URL, auto-select first event
        const firstEvent = events[0];
        const params = new URLSearchParams(searchParams.toString());
        params.set('eventId', firstEvent.id);
        window.history.replaceState({}, '', `/guests?${params.toString()}`);
        setSelectedEvent(firstEvent);
      }
    } else {
      setSelectedEvent(null);
    }
  }, [eventId, events, searchParams]);

  const handleEventSelect = (event: Event) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set('eventId', event.id);
    window.history.pushState({}, '', `/guests?${params.toString()}`);
    setSelectedEvent(event);
    setSidebarOpen(false); // Close sidebar on mobile
  };

  // Load guests when event changes
  useEffect(() => {
    if (selectedEvent) {
      loadGuests(selectedEvent.id);
    } else {
      setGuests([]);
    }
  }, [selectedEvent]);

  const loadEvents = async () => {
    try {
      setLoading(true);
      console.log('Loading events...');
      const data = await api.events.list();
      console.log('Events loaded:', data);
      setEvents(data);
    } catch (error: any) {
      console.error('Failed to load events:', error);
      toast.error(error.message || 'Failed to load events');
    } finally {
      setLoading(false);
    }
  };

  const loadGuests = async (eventId: string) => {
    try {
      setGuestsLoading(true);
      const data = await listGuests(eventId);
      setGuests(data);
    } catch (error: any) {
      toast.error(error.message || 'Failed to load guests');
    } finally {
      setGuestsLoading(false);
    }
  };

  // Load guest stats
  const [guestStats, setGuestStats] = useState<GuestStatsType>({
    total: 0,
    invited: 0,
    registered: 0,
    checkedIn: 0,
    declined: 0,
  });

  useEffect(() => {
    if (selectedEvent) {
      getGuestStats(selectedEvent.id).then(setGuestStats).catch(console.error);
    }
  }, [selectedEvent]);

  // Get unique values for filters
  const availableTags = useMemo(() => {
    const tags = new Set<string>();
    guests.forEach(guest => {
      guest.tags?.forEach(tag => tags.add(tag));
    });
    return Array.from(tags).sort();
  }, [guests]);

  const availableCompanies = useMemo(() => {
    const companies = new Set<string>();
    guests.forEach(guest => {
      if (guest.company) companies.add(guest.company);
    });
    return Array.from(companies).sort();
  }, [guests]);

  // Filter guests based on current filters
  const filteredGuests = useMemo(() => {
    return guests.filter(guest => {
      // Search filter
      if (filters.search) {
        const searchLower = filters.search.toLowerCase();
        const matchesSearch = 
          guest.email.toLowerCase().includes(searchLower) ||
          guest.name.toLowerCase().includes(searchLower) ||
          guest.company?.toLowerCase().includes(searchLower);
        if (!matchesSearch) return false;
      }

      // Status filter
      if (filters.status.length > 0 && !filters.status.includes(guest.status)) {
        return false;
      }

      // Tags filter
      if (filters.tags.length > 0) {
        const guestTags = guest.tags || [];
        const hasMatchingTag = filters.tags.some(tag => guestTags.includes(tag));
        if (!hasMatchingTag) return false;
      }

      // RSVP filter
      if (filters.rsvp.length > 0 && guest.rsvp && !filters.rsvp.includes(guest.rsvp)) {
        return false;
      }

      // Company filter
      if (filters.company && guest.company !== filters.company) {
        return false;
      }

      return true;
    });
  }, [guests, filters]);

  const handleCreateGuest = async (data: CreateGuestData) => {
    try {
      const newGuest = await createGuest(selectedEvent!.id, data);
      setGuests(prev => [...prev, newGuest]);
      // Refresh stats
      getGuestStats(selectedEvent!.id).then(setGuestStats).catch(console.error);
      toast.success('Guest created successfully');
    } catch (error: any) {
      toast.error(error.message || 'Failed to create guest');
      throw error;
    }
  };

  const handleUpdateGuest = async (data: UpdateGuestData) => {
    const previousGuest = guests.find(g => g.id === data.id);
    if (!previousGuest) return;

    // Optimistic update
    setGuests(prev => prev.map(guest => 
      guest.id === data.id ? { ...guest, ...data, updatedAt: new Date().toISOString() } : guest
    ));

    try {
      const updatedGuest = await updateGuest(selectedEvent!.id, data.id, data);
      setGuests(prev => prev.map(guest => 
        guest.id === data.id ? updatedGuest : guest
      ));
      // Refresh stats
      getGuestStats(selectedEvent!.id).then(setGuestStats).catch(console.error);
      toast.success('Guest updated successfully');
    } catch (error: any) {
      // Rollback optimistic update on failure
      setGuests(prev => prev.map(guest => 
        guest.id === data.id ? previousGuest : guest
      ));
      toast.error(error.message || 'Failed to update guest');
      throw error;
    }
  };

  const handleDeleteGuest = async (guestId: string) => {
    if (!window.confirm('Are you sure you want to delete this guest?')) return;

    const guestToDelete = guests.find(g => g.id === guestId);
    if (!guestToDelete) return;

    // Optimistic update
    setGuests(prev => prev.filter(g => g.id !== guestId));

    try {
      await deleteGuests(selectedEvent!.id, [guestId]);
      // Refresh stats
      getGuestStats(selectedEvent!.id).then(setGuestStats).catch(console.error);
      toast.success('Guest deleted successfully');
    } catch (error: any) {
      // Rollback optimistic update on failure
      setGuests(prev => [...prev, guestToDelete]);
      toast.error(error.message || 'Failed to delete guest');
    }
  };

  const handleCheckIn = async (guestId: string) => {
    const guest = guests.find(g => g.id === guestId);
    if (!guest) return;

    const newStatus = guest.status === 'checked_in' ? 'registered' : 'checked_in';
    const previousStatus = guest.status;

    // Optimistic update
    setGuests(prev => prev.map(g => 
      g.id === guestId ? { ...g, status: newStatus, updatedAt: new Date().toISOString() } : g
    ));

    try {
      await updateGuest(selectedEvent!.id, guestId, { status: newStatus });
      // Refresh stats after successful update
      getGuestStats(selectedEvent!.id).then(setGuestStats).catch(console.error);
      toast.success(`Guest ${newStatus === 'checked_in' ? 'checked in' : 'check-in undone'} successfully`);
    } catch (error: any) {
      // Rollback optimistic update on failure
      setGuests(prev => prev.map(g => 
        g.id === guestId ? { ...g, status: previousStatus } : g
      ));
      toast.error(error.message || 'Failed to update check-in status');
    }
  };

  const handleResendInvite = async (guestId: string) => {
    try {
      await resendInvite(selectedEvent!.id, [guestId]);
      toast.success('Invitation sent successfully');
    } catch (error: any) {
      toast.error(error.message || 'Failed to send invitation');
    }
  };

  const handleBulkAction = async (action: string, guestIds: string[]) => {
    try {
      switch (action) {
        case 'invite':
          await sendInvite(selectedEvent!.id, guestIds);
          toast.success(`Invitations sent to ${guestIds.length} guests`);
          break;
        case 'resend':
          await resendInvite(selectedEvent!.id, guestIds);
          toast.success(`Invitations resent to ${guestIds.length} guests`);
          break;
        case 'export':
          const selectedGuests = guests.filter(g => guestIds.includes(g.id));
          exportGuestsToCSV(selectedGuests, `guests_selected_${new Date().toISOString().split('T')[0]}.csv`);
          toast.success(`Exported ${guestIds.length} guests to CSV`);
          break;
        case 'delete':
          if (window.confirm(`Are you sure you want to delete ${guestIds.length} guests?`)) {
            await deleteGuests(selectedEvent!.id, guestIds);
            setGuests(prev => prev.filter(g => !guestIds.includes(g.id)));
            // Refresh stats
            getGuestStats(selectedEvent!.id).then(setGuestStats).catch(console.error);
            toast.success(`${guestIds.length} guests deleted successfully`);
          }
          break;
      }
    } catch (error: any) {
      toast.error(error.message || `Failed to ${action} guests`);
    }
  };

  const handleImportGuests = async (guestData: CreateGuestData[]) => {
    try {
      const newGuests = await Promise.all(
        guestData.map(data => createGuest(selectedEvent!.id, data))
      );
      setGuests(prev => [...prev, ...newGuests]);
      // Refresh stats
      getGuestStats(selectedEvent!.id).then(setGuestStats).catch(console.error);
      toast.success(`Imported ${guestData.length} guests successfully`);
    } catch (error: any) {
      toast.error(error.message || 'Failed to import guests');
      throw error;
    }
  };

  const tabs = [
    { id: 'schedule', label: 'Schedule', href: '/', icon: '📅' },
    { id: 'guests', label: 'Guest List', href: '/guests', icon: '👥' },
    { id: 'broadcast', label: 'Broadcast Messages', href: '/broadcast', icon: '📢' },
    { id: 'rooms', label: 'Rooming Plan', href: '/rooms', icon: '🏨' },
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
                        const isActive = tab.id === 'guests';
                        return (
                          <button
                            key={tab.id}
                            onClick={() => window.location.href = `${tab.href}?eventId=${selectedEvent.id}`}
                            className={clsx(
                              'flex items-center space-x-3 px-6 py-3 rounded-xl font-semibold text-base transition-all duration-200 whitespace-nowrap',
                              isActive
                                ? 'bg-orange-500 text-white shadow-lg shadow-orange-500/25'
                                : 'bg-gray-100 text-gray-700 hover:bg-gray-200 hover:text-gray-900'
                            )}
                          >
                            <span className="text-lg">{tab.icon}</span>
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
                          const isActive = tab.id === 'guests';
                          return (
                            <button
                              key={tab.id}
                              onClick={() => window.location.href = `${tab.href}?eventId=${selectedEvent.id}`}
                              className={clsx(
                                'flex items-center space-x-2 px-4 py-2 rounded-full font-medium text-sm transition-all duration-200 whitespace-nowrap',
                                isActive
                                  ? 'bg-orange-500 text-white shadow-md'
                                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                              )}
                            >
                              <span className="text-sm">{tab.icon}</span>
                              <span>{tab.label}</span>
                            </button>
                          );
                        })}
                      </nav>
                    </div>
                  </div>
                </div>
              </div>

              {/* Guest Stats - Responsive grid */}
              <div className="bg-white border-b border-gray-200 px-6 py-4 shadow-sm">
                <GuestStats stats={guestStats} loading={guestsLoading} />
              </div>

              {/* Actions + Search Bar - Responsive layout */}
              <div className="bg-white border-b border-gray-200 px-6 py-4 shadow-sm">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  {/* Actions - Left side */}
                  <div className="flex flex-wrap items-center gap-3">
                    <Button
                      onClick={() => {
                        setEditingGuest(null);
                        setShowGuestModal(true);
                      }}
                      className="flex items-center space-x-2"
                    >
                      <Plus className="h-4 w-4" />
                      <span>Add Guest</span>
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => setShowImportModal(true)}
                      className="flex items-center space-x-2"
                    >
                      <Upload className="h-4 w-4" />
                      <span>Import CSV</span>
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => exportGuestsToCSV(guests)}
                      className="flex items-center space-x-2"
                    >
                      <Download className="h-4 w-4" />
                      <span>Export All</span>
                    </Button>
                  </div>
                  
                  {/* Search + Count - Right side */}
                  <div className="flex items-center gap-4">
                    <div className="text-sm text-gray-500">
                      {filteredGuests.length} of {guests.length} guests
                    </div>
                  </div>
                </div>
              </div>

              {/* Filters */}
              <div className="bg-white border-b border-gray-200 px-6 py-4 shadow-sm">
                <GuestFilters
                  filters={filters}
                  onFiltersChange={setFilters}
                  availableTags={availableTags}
                  availableCompanies={availableCompanies}
                />
              </div>

              {/* Guest Table - Prevent clipping */}
              <div className="flex-1 overflow-auto">
                <div className="min-w-[1000px] px-6 py-4">
                  <GuestListTable
                    guests={filteredGuests}
                    loading={guestsLoading}
                    onEditGuest={(guest) => {
                      setEditingGuest(guest);
                      setShowGuestModal(true);
                    }}
                    onDeleteGuest={handleDeleteGuest}
                    onCheckIn={handleCheckIn}
                    onResendInvite={handleResendInvite}
                    onBulkAction={handleBulkAction}
                  />
                </div>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-center min-h-[70vh]">
              <div className="text-center">
                <div className="text-gray-400 text-6xl mb-4">👥</div>
                <h3 className="text-lg font-medium text-gray-900 mb-1">No event selected</h3>
                <p className="text-gray-500">Please select an event from the sidebar to view its guests</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Modals */}
      <AddEditGuestModal
        isOpen={showGuestModal}
        onClose={() => setShowGuestModal(false)}
        guest={editingGuest}
        onSave={async (data: CreateGuestData | UpdateGuestData) => {
          if (editingGuest) {
            await handleUpdateGuest(data as UpdateGuestData);
          } else {
            await handleCreateGuest(data as CreateGuestData);
          }
        }}
      />

      <CsvImportModal
        isOpen={showImportModal}
        onClose={() => setShowImportModal(false)}
        onImport={handleImportGuests}
      />
    </div>
  );
}
