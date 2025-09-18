'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Calendar, Users, Megaphone, Building } from 'lucide-react';
import clsx from 'clsx';
import Button from '../../../lib/ui/Button';
import Badge from '../../../lib/ui/Badge';
import Spinner from '../../../lib/ui/Spinner';
import { Broadcast, Event } from '../../../lib/types';
import { broadcastApi } from '../../../lib/broadcastApi';
import { toast } from 'react-hot-toast';
import { formatDate } from '../../../lib/dateUtils';
import SendMessageForm from '../../../components/broadcast/SendMessageForm';
import SentTab from '../../../components/broadcast/SentTab';
import DraftsTab from '../../../components/broadcast/DraftsTab';

export default function BroadcastPage() {
  const [drafts, setDrafts] = useState<Broadcast[]>([]);
  const [sent, setSent] = useState<Broadcast[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [editingDraft, setEditingDraft] = useState<Broadcast | null>(null);
  const [activeSubTab, setActiveSubTab] = useState<'send' | 'sent' | 'drafts'>('send');
  const router = useRouter();
  const searchParams = useSearchParams();
  const eventId = searchParams.get('eventId');

  useEffect(() => {
    loadData();
  }, [eventId]);

  useEffect(() => {
    // Handle sub-tab from URL query
    const subTab = searchParams.get('subTab') as 'send' | 'sent' | 'drafts';
    if (subTab && ['send', 'sent', 'drafts'].includes(subTab)) {
      setActiveSubTab(subTab);
    }
  }, [searchParams]);

  const loadData = async () => {
    try {
      setLoading(true);
      
      // Mock event data for testing (bypassing API)
      const mockEvent = {
        id: eventId || '1',
        name: 'Tech Conference 2024',
        description: 'Annual technology conference featuring the latest innovations',
        startDate: '2024-01-20T09:00:00Z',
        endDate: '2024-01-22T17:00:00Z',
        timezone: 'America/New_York',
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z'
      };
      setSelectedEvent(mockEvent);
      
      // Load broadcasts using the new API
      const [draftsData, sentData] = await Promise.all([
        broadcastApi.getDrafts(),
        broadcastApi.getSent()
      ]);
      setDrafts(draftsData);
      setSent(sentData);
    } catch (error) {
      toast.error('Failed to load data');
      console.error('Failed to load data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveDraft = async (broadcastData: any) => {
    try {
      if (editingDraft) {
        // Update existing draft
        const updatedDraft = await broadcastApi.update(editingDraft.id, {
          subject: broadcastData.subject,
          body: broadcastData.body,
          audience: broadcastData.audience,
          attachments: broadcastData.attachments || []
        });
        if (updatedDraft) {
          setDrafts(prev => prev.map(d => d.id === editingDraft.id ? updatedDraft : d));
        }
        setEditingDraft(null);
        toast.success('Draft updated successfully');
      } else {
        // Create new draft
        const newDraft = await broadcastApi.create({
          subject: broadcastData.subject,
          body: broadcastData.body,
          status: 'DRAFT',
          audience: broadcastData.audience,
          attachments: broadcastData.attachments || []
        });
        setDrafts(prev => [newDraft, ...prev]);
        toast.success('Draft saved successfully');
      }
    } catch (error) {
      toast.error('Failed to save draft');
    }
  };

  const handleSendMessage = async (broadcastData: any) => {
    try {
      if (editingDraft) {
        // Send existing draft
        const sentMessage = await broadcastApi.send(editingDraft.id);
        if (sentMessage) {
          setDrafts(prev => prev.filter(d => d.id !== editingDraft.id));
          setSent(prev => [sentMessage, ...prev]);
          setEditingDraft(null);
        }
      } else {
        // Create and send new message
        const newBroadcast = await broadcastApi.create({
          subject: broadcastData.subject,
          body: broadcastData.body,
          status: 'DRAFT',
          audience: broadcastData.audience,
          attachments: broadcastData.attachments || []
        });
        const sentMessage = await broadcastApi.send(newBroadcast.id);
        if (sentMessage) {
          setSent(prev => [sentMessage, ...prev]);
        }
      }
      toast.success('Message sent successfully');
    } catch (error) {
      toast.error('Failed to send message');
    }
  };

  const handleEditDraft = (broadcast: Broadcast) => {
    setEditingDraft(broadcast);
    setActiveSubTab('send');
  };

  const handleSubTabChange = (subTab: 'send' | 'sent' | 'drafts') => {
    setActiveSubTab(subTab);
    // Update URL query
    const params = new URLSearchParams(searchParams.toString());
    params.set('subTab', subTab);
    router.push(`/broadcast?${params.toString()}`);
  };

  // Primary navigation tabs (matching Schedule/Guest List)
  const primaryTabs = [
    {
      id: 'schedule',
      label: 'Schedule',
      href: '/',
      icon: Calendar,
      active: false,
    },
    {
      id: 'guests',
      label: 'Guest List',
      href: '/guests',
      icon: Users,
      active: false,
    },
    {
      id: 'broadcast',
      label: 'Broadcast Messages',
      href: '/broadcast',
      icon: Megaphone,
      active: true,
    },
    {
      id: 'rooms',
      label: 'Rooming Plan',
      href: '/rooms',
      icon: Building,
      active: false,
    },
  ];

  // Secondary navigation tabs (Broadcast sub-tabs)
  const secondaryTabs = [
    {
      id: 'send' as const,
      label: 'Send Message',
      count: null,
    },
    {
      id: 'sent' as const,
      label: 'Sent',
      count: sent.length,
    },
    {
      id: 'drafts' as const,
      label: 'Drafts',
      count: drafts.length,
    },
  ];

  const getAttachmentBadge = (attachments?: { name: string; url: string }[]) => {
    if (!attachments || attachments.length === 0) {
      return null;
    }
    return (
      <Badge variant="info">
        📎 {attachments.length}
      </Badge>
    );
  };

  const columns = [
    { 
      key: 'subject', 
      title: 'Subject',
      render: (value: string) => (
        <div className="font-medium text-gray-900">{value}</div>
      )
    },
    {
      key: 'body',
      title: 'Preview',
      render: (value: string) => (
        <div className="text-sm text-gray-600 max-w-xs truncate">
          {value}
        </div>
      ),
    },
    { 
      key: 'createdAt', 
      title: 'Created',
      render: (value: string) => (
        <div className="text-sm">
          <div>{new Date(value).toLocaleDateString()}</div>
          <div className="text-gray-500">
            {new Date(value).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </div>
        </div>
      )
    },
    {
      key: 'attachments',
      title: 'Attachments',
      render: (value: any, broadcast: Broadcast) => getAttachmentBadge(broadcast.attachments),
    },
    {
      key: 'actions',
      title: 'Actions',
      render: (_: any, broadcast: Broadcast) => (
        <div className="flex space-x-2">
          <Button size="sm" variant="outline">
            View
          </Button>
          {broadcast.status === 'DRAFT' && (
            <Button size="sm">
              Send
            </Button>
          )}
        </div>
      ),
    },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Spinner size="lg" />
      </div>
    );
  }

  if (!selectedEvent) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="text-gray-400 text-6xl mb-4">📢</div>
          <h3 className="text-lg font-medium text-gray-900 mb-1">No event selected</h3>
          <p className="text-gray-500">Please select an event from the sidebar to view broadcasts</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-[70vh]">
      {/* Event Header - Matching Schedule/Guest List structure */}
      <div className="bg-white border-b border-gray-200">
        {/* Desktop/Tablet: Full header with tabs below */}
        <div className="hidden md:block">
          <div className="px-6 py-6">
            <h1 className="text-3xl font-bold text-gray-900">{selectedEvent.name}</h1>
            {selectedEvent.description && (
              <p className="mt-2 text-gray-600">{selectedEvent.description}</p>
            )}
          </div>
          
          {/* Primary Navigation Tabs - Desktop: single row, Tablet: scrollable */}
          <div className="px-6 pb-4">
            <nav className="flex space-x-2 overflow-x-auto">
              {primaryTabs.map((tab) => {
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
                {primaryTabs.map((tab) => {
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

      {/* Secondary Navigation - Broadcast Sub-tabs */}
      <div className="bg-white border-b border-gray-200">
        <div className="px-6 py-4">
          <nav className="flex space-x-2">
            {secondaryTabs.map((tab) => {
              const isActive = activeSubTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => handleSubTabChange(tab.id)}
                  className={clsx(
                    'flex items-center space-x-3 px-6 py-3 rounded-xl font-semibold text-base transition-all duration-200 whitespace-nowrap',
                    isActive
                      ? 'bg-orange-500 text-white shadow-lg shadow-orange-500/25'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200 hover:text-gray-900'
                  )}
                >
                  <span>{tab.label}</span>
                  {tab.count !== null && tab.count > 0 && (
                    <span
                      className={clsx(
                        'inline-flex items-center justify-center px-2.5 py-1 rounded-full text-sm font-medium',
                        isActive
                          ? 'bg-orange-400 text-white'
                          : 'bg-gray-200 text-gray-600'
                      )}
                    >
                      {tab.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Tab Content */}
      <div className="flex-1 overflow-auto">
        <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
          <div className="px-4 py-6 sm:px-0">
            {activeSubTab === 'send' && (
              <div className="bg-white shadow rounded-lg">
                <SendMessageForm
                  event={selectedEvent}
                  draft={editingDraft}
                  onSaveDraft={handleSaveDraft}
                  onSendMessage={handleSendMessage}
                  onCancel={() => setEditingDraft(null)}
                />
              </div>
            )}
            
            {activeSubTab === 'sent' && (
              <div className="bg-white shadow rounded-lg p-6">
                <SentTab eventTimezone={selectedEvent?.timezone} />
              </div>
            )}
            
            {activeSubTab === 'drafts' && (
              <div className="bg-white shadow rounded-lg p-6">
                <DraftsTab 
                  onEditDraft={handleEditDraft}
                  eventTimezone={selectedEvent?.timezone}
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}