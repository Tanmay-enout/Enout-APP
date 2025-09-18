'use client';

import { useState, useEffect } from 'react';
import Button from '../../lib/ui/Button';
import Badge from '../../lib/ui/Badge';
import { Broadcast } from '../../lib/types';
import { broadcastApi } from '../../lib/broadcastApi';
import { formatDate } from '../../lib/dateUtils';
import { toast } from 'react-hot-toast';
import { Edit, Trash2, Eye } from 'lucide-react';

interface DraftsTabProps {
  onEditDraft: (broadcast: Broadcast) => void;
  eventTimezone?: string;
}

// formatDate is now imported from dateUtils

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

  return summary;
};

export default function DraftsTab({ onEditDraft, eventTimezone }: DraftsTabProps) {
  const [drafts, setDrafts] = useState<Broadcast[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    loadDrafts();
  }, []);

  const loadDrafts = async () => {
    try {
      setLoading(true);
      const data = await broadcastApi.getDrafts();
      setDrafts(data);
    } catch (error) {
      toast.error('Failed to load drafts');
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (broadcast: Broadcast) => {
    onEditDraft(broadcast);
  };

  const handleDelete = async (broadcast: Broadcast) => {
    if (!confirm(`Are you sure you want to delete "${broadcast.subject}"? This action cannot be undone.`)) {
      return;
    }

    try {
      setDeletingId(broadcast.id);
      await broadcastApi.delete(broadcast.id);
      setDrafts(prev => prev.filter(d => d.id !== broadcast.id));
      toast.success('Draft deleted successfully');
    } catch (error) {
      toast.error('Failed to delete draft');
    } finally {
      setDeletingId(null);
    }
  };

  const handleView = (broadcast: Broadcast) => {
    // For now, just show a preview in an alert
    // In a real app, this might open a read-only modal
    const preview = broadcast.body.length > 200 
      ? broadcast.body.substring(0, 200) + '...'
      : broadcast.body;
    
    alert(`Subject: ${broadcast.subject}\n\nPreview:\n${preview}`);
  };

  const columns = [
    {
      key: 'subject',
      title: 'Subject',
      render: (value: any) => (
        <div className="font-medium text-gray-900">{value || ''}</div>
      )
    },
    {
      key: 'updatedAt',
      title: 'Last Edited',
      render: (value: string, broadcast: Broadcast) => {
        const dateToShow = broadcast.updatedAt || broadcast.createdAt;
        return (
          <div className="text-sm text-gray-600">
            {formatDate(dateToShow, eventTimezone)}
          </div>
        );
      },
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
      key: 'attachments',
      title: 'Attachments',
      render: (value: any, broadcast: Broadcast) => {
        if (!broadcast.attachments || broadcast.attachments.length === 0) {
          return <span className="text-sm text-gray-400">None</span>;
        }
        return (
          <Badge variant="info">
            📎 {broadcast.attachments.length}
          </Badge>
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
            onClick={() => handleEdit(broadcast)}
          >
            <Edit className="h-4 w-4 mr-1" />
            Edit
          </Button>
          <Button
            size="sm"
            variant="danger"
            onClick={() => handleDelete(broadcast)}
            loading={deletingId === broadcast.id}
          >
            <Trash2 className="h-4 w-4 mr-1" />
            Delete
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
      {/* Table */}
      <div className="bg-white shadow rounded-lg overflow-hidden">
        {drafts.length > 0 ? (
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
                {drafts.map((draft) => (
                  <tr key={draft.id}>
                    {columns.map((column) => (
                      <td key={column.key} className="px-3 sm:px-6 py-4 whitespace-nowrap">
                        {column.render(String(draft[column.key as keyof Broadcast] || ''), draft)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-8 text-center text-gray-500">
            <p>No draft broadcasts found.</p>
            <p className="text-sm mt-1">Create your first broadcast using the &quot;Send Message&quot; tab.</p>
          </div>
        )}
      </div>
    </div>
  );
}
