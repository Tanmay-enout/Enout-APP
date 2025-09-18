'use client';

import { useState, useEffect } from 'react';
import Button from '../../lib/ui/Button';
import Input from '../../lib/ui/Input';
import Select from '../../lib/ui/Select';
import Badge from '../../lib/ui/Badge';
import { Broadcast, BroadcastRecipient } from '../../lib/types';
import { broadcastApi } from '../../lib/broadcastApi';
import { formatDate } from '../../lib/dateUtils';
import { toast } from 'react-hot-toast';
import { Search, Eye, Copy, Download, X } from 'lucide-react';

interface SentTabProps {
  eventTimezone?: string;
}

interface BroadcastDetailModalProps {
  broadcast: Broadcast | null;
  isOpen: boolean;
  onClose: () => void;
  eventTimezone?: string;
}

const STATUS_OPTIONS = [
  { value: '', label: 'All Status' },
  { value: 'SENT', label: 'Sent' },
  { value: 'PROCESSING', label: 'Processing' },
  { value: 'FAILED', label: 'Failed' },
  { value: 'CANCELED', label: 'Canceled' },
];

const getStatusBadge = (status: string) => {
  const variants = {
    SENT: 'success',
    PROCESSING: 'warning',
    FAILED: 'danger',
    CANCELED: 'default',
  } as const;

  return (
    <Badge variant={variants[status as keyof typeof variants] || 'default'}>
      {status.toLowerCase()}
    </Badge>
  );
};

const formatAudienceSummary = (broadcast: Broadcast) => {
  const { audience } = broadcast;
  if (!audience) return 'All';

  let summary = audience.type;
  if (audience.tags && audience.tags.length > 0) {
    summary += ` + ${audience.tags.join(', ')}`;
  }
  if (audience.roles && audience.roles.length > 0) {
    summary += ` + ${audience.roles.join(', ')}`;
  }

  const total = broadcast.totalCount || 0;
  return `${summary} (${total})`;
};

// formatDate is now imported from dateUtils

const BroadcastDetailModal = ({ broadcast, isOpen, onClose, eventTimezone }: BroadcastDetailModalProps) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'recipients'>('overview');
  const [recipients, setRecipients] = useState<BroadcastRecipient[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen && broadcast) {
      loadRecipients();
    }
  }, [isOpen, broadcast]);

  const loadRecipients = async () => {
    if (!broadcast) return;
    
    setLoading(true);
    try {
      const data = await broadcastApi.getRecipients(broadcast.id);
      setRecipients(data);
    } catch (error) {
      toast.error('Failed to load recipients');
    } finally {
      setLoading(false);
    }
  };

  const handleExportCSV = async () => {
    if (!broadcast) return;
    
    try {
      const csv = await broadcastApi.exportRecipientsToCSV(broadcast.id);
      const blob = new Blob([csv], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `broadcast-${broadcast.id}-recipients.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
      toast.success('CSV exported successfully');
    } catch (error) {
      toast.error('Failed to export CSV');
    }
  };

  const renderMessagePreview = () => {
    if (!broadcast) return null;

    // Sample guest data for preview
    const sampleGuest = {
      name: 'John Doe',
      email: 'john@example.com'
    };

    const sampleEvent = {
      name: 'Tech Conference 2024',
      startDate: 'January 20, 2024',
      endDate: 'January 22, 2024',
      timezone: eventTimezone || 'UTC'
    };

    // Replace template variables
    let preview = broadcast.body;
    preview = preview.replace(/\{\{guest\.name\}\}/g, sampleGuest.name);
    preview = preview.replace(/\{\{event\.name\}\}/g, sampleEvent.name);
    preview = preview.replace(/\{\{event\.startDate\}\}/g, sampleEvent.startDate);
    preview = preview.replace(/\{\{event\.endDate\}\}/g, sampleEvent.endDate);
    preview = preview.replace(/\{\{event\.timezone\}\}/g, sampleEvent.timezone);

    return (
      <div className="space-y-4">
        <div className="bg-gray-50 p-4 rounded-lg">
          <h4 className="font-medium text-gray-900 mb-2">Message Preview</h4>
          <div className="text-sm text-gray-600 whitespace-pre-wrap">{preview}</div>
        </div>
        <div className="text-xs text-gray-500">
          * This preview shows how the message would appear to a sample recipient
        </div>
      </div>
    );
  };

  const renderRecipients = () => {
    if (loading) {
      return (
        <div className="flex items-center justify-center py-8">
          <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
        </div>
      );
    }

    return (
      <div className="space-y-4">
        <div className="flex justify-between items-center">
          <h4 className="font-medium text-gray-900">Recipients ({recipients.length})</h4>
          <Button size="sm" variant="outline" onClick={handleExportCSV}>
            <Download className="h-4 w-4 mr-2" />
            Export CSV
          </Button>
        </div>
        
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Email
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Sent At
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Error
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {recipients.map((recipient) => (
                <tr key={recipient.id}>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {recipient.email}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <Badge variant={recipient.status === 'delivered' ? 'success' : recipient.status === 'failed' ? 'danger' : 'warning'}>
                      {recipient.status}
                    </Badge>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {recipient.sentAt ? formatDate(recipient.sentAt, eventTimezone) : '-'}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-500">
                    {recipient.error || '-'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  if (!isOpen || !broadcast) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      <div className="absolute inset-0 bg-black bg-opacity-50" onClick={onClose} />
      <div className="absolute right-0 top-0 h-full w-full max-w-2xl bg-white shadow-xl">
        <div className="flex flex-col h-full">
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-gray-200">
            <h3 className="text-lg font-medium text-gray-900">{broadcast.subject}</h3>
            <button
              onClick={onClose}
              className="p-2 text-gray-400 hover:text-gray-600 transition-colors"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-auto">
            <div className="p-6 space-y-6">
              {/* Status and counts */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-gray-500">Status</label>
                  <div className="mt-1">{getStatusBadge(broadcast.status)}</div>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">Sent At</label>
                  <div className="mt-1 text-sm text-gray-900">
                    {broadcast.sentAt ? formatDate(broadcast.sentAt, eventTimezone) : '-'}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="text-sm font-medium text-gray-500">Total</label>
                  <div className="mt-1 text-lg font-semibold text-gray-900">{broadcast.totalCount || 0}</div>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">Delivered</label>
                  <div className="mt-1 text-lg font-semibold text-green-600">{broadcast.deliveredCount || 0}</div>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">Failed</label>
                  <div className="mt-1 text-lg font-semibold text-red-600">{broadcast.failedCount || 0}</div>
                </div>
              </div>

              {/* Progress bar */}
              {broadcast.totalCount && broadcast.totalCount > 0 && (
                <div>
                  <label className="text-sm font-medium text-gray-500">Delivery Progress</label>
                  <div className="mt-2">
                    <div className="flex justify-between text-sm text-gray-600 mb-1">
                      <span>{broadcast.deliveredCount || 0} delivered</span>
                      <span>{broadcast.totalCount} total</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-green-600 h-2 rounded-full transition-all duration-300"
                        style={{ width: `${((broadcast.deliveredCount || 0) / broadcast.totalCount) * 100}%` }}
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Tabs */}
              <div className="border-b border-gray-200">
                <nav className="-mb-px flex space-x-8">
                  <button
                    onClick={() => setActiveTab('overview')}
                    className={`py-2 px-1 border-b-2 font-medium text-sm ${
                      activeTab === 'overview'
                        ? 'border-blue-500 text-blue-600'
                        : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                    }`}
                  >
                    Overview
                  </button>
                  <button
                    onClick={() => setActiveTab('recipients')}
                    className={`py-2 px-1 border-b-2 font-medium text-sm ${
                      activeTab === 'recipients'
                        ? 'border-blue-500 text-blue-600'
                        : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                    }`}
                  >
                    Recipients
                  </button>
                </nav>
              </div>

              {/* Tab content */}
              <div className="mt-4">
                {activeTab === 'overview' && renderMessagePreview()}
                {activeTab === 'recipients' && renderRecipients()}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default function SentTab({ eventTimezone }: SentTabProps) {
  const [broadcasts, setBroadcasts] = useState<Broadcast[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [selectedBroadcast, setSelectedBroadcast] = useState<Broadcast | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);

  useEffect(() => {
    loadBroadcasts();
  }, []);

  const loadBroadcasts = async () => {
    try {
      setLoading(true);
      const data = await broadcastApi.getSent();
      setBroadcasts(data);
    } catch (error) {
      toast.error('Failed to load sent broadcasts');
    } finally {
      setLoading(false);
    }
  };

  const handleView = (broadcast: Broadcast) => {
    setSelectedBroadcast(broadcast);
    setIsDetailOpen(true);
  };

  const handleDuplicate = async (broadcast: Broadcast) => {
    try {
      const duplicateData = {
        ...broadcast,
        status: 'DRAFT' as const,
        sentAt: undefined,
        deliveredCount: undefined,
        failedCount: undefined,
        totalCount: undefined,
        recipients: undefined,
      };
      
      await broadcastApi.create(duplicateData);
      toast.success('Broadcast duplicated as draft');
    } catch (error) {
      toast.error('Failed to duplicate broadcast');
    }
  };

  const filteredBroadcasts = broadcasts.filter(broadcast => {
    const matchesSearch = broadcast.subject.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = !statusFilter || broadcast.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const columns = [
    {
      key: 'subject',
      title: 'Subject',
      render: (value: string) => (
        <div className="font-medium text-gray-900">{value}</div>
      )
    },
    {
      key: 'audience',
      title: 'Audience',
      render: (value: any, broadcast: Broadcast) => (
        <div className="text-sm text-gray-600">
          {formatAudienceSummary(broadcast)}
        </div>
      ),
    },
    {
      key: 'sentAt',
      title: 'Sent At',
      render: (value: string) => (
        <div className="text-sm text-gray-600">
          {value ? formatDate(value, eventTimezone) : '-'}
        </div>
      ),
    },
    {
      key: 'status',
      title: 'Status',
      render: (value: string) => getStatusBadge(value),
    },
    {
      key: 'delivery',
      title: 'Delivered',
      render: (value: any, broadcast: Broadcast) => {
        const delivered = broadcast.deliveredCount || 0;
        const total = broadcast.totalCount || 0;
        const percentage = total > 0 ? (delivered / total) * 100 : 0;
        
        return (
          <div className="space-y-1">
            <div className="text-sm text-gray-600">
              {delivered}/{total}
            </div>
            <div className="w-full bg-gray-200 rounded-full h-1">
              <div
                className="bg-green-600 h-1 rounded-full transition-all duration-300"
                style={{ width: `${percentage}%` }}
              />
            </div>
          </div>
        );
      },
    },
    {
      key: 'actions',
      title: 'Actions',
      render: (value: any, broadcast: Broadcast) => (
        <div className="flex space-x-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => handleView(broadcast)}
          >
            <Eye className="h-4 w-4 mr-1" />
            View
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => handleDuplicate(broadcast)}
          >
            <Copy className="h-4 w-4 mr-1" />
            Duplicate
          </Button>
        </div>
      ),
    },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header with search and filters */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between space-y-3 lg:space-y-0">
        <div className="flex-1 max-w-md">
          <Input
            placeholder="Search by subject..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full"
          />
        </div>
        <div className="flex items-center space-x-3">
          <Select
            options={STATUS_OPTIONS}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-40"
          />
        </div>
      </div>

      {/* Table */}
      <div className="bg-white shadow rounded-lg overflow-hidden">
        {filteredBroadcasts.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  {columns.map((column) => (
                    <th
                      key={column.key}
                      className="px-3 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                    >
                      {column.title}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredBroadcasts.map((broadcast) => (
                  <tr key={broadcast.id}>
                    {columns.map((column) => (
                      <td key={column.key} className="px-3 sm:px-6 py-4 whitespace-nowrap">
                        {column.render(broadcast[column.key as keyof Broadcast], broadcast)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-8 text-center text-gray-500">
            <p>No sent broadcasts found.</p>
          </div>
        )}
      </div>

      {/* Detail Modal */}
      <BroadcastDetailModal
        broadcast={selectedBroadcast}
        isOpen={isDetailOpen}
        onClose={() => {
          setIsDetailOpen(false);
          setSelectedBroadcast(null);
        }}
        eventTimezone={eventTimezone}
      />
    </div>
  );
}
