'use client';

import { useState, useEffect } from 'react';
import Modal from '../../lib/ui/Modal';
import Button from '../../lib/ui/Button';
import Input from '../../lib/ui/Input';
import Textarea from '../../lib/ui/Textarea';
import { CalendarItem } from '../../lib/types';
import { api } from '../../lib/api';
import { toast } from '../../lib/use-toast';

interface EventEditorModalProps {
  isOpen: boolean;
  onClose: () => void;
  session?: CalendarItem | null;
  eventId: string;
  onSuccess: () => void;
}

interface SessionFormData {
  title: string;
  description: string;
  start: string;
  end: string;
  location: string;
}

export default function EventEditorModal({
  isOpen,
  onClose,
  session,
  eventId,
  onSuccess,
}: EventEditorModalProps) {
  const [formData, setFormData] = useState<SessionFormData>({
    title: '',
    description: '',
    start: '',
    end: '',
    location: '',
  });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Reset form when modal opens/closes or session changes
  useEffect(() => {
    if (isOpen) {
      if (session) {
        setFormData({
          title: session.title,
          description: session.description || '',
          start: new Date(session.start).toISOString().slice(0, 16),
          end: new Date(session.end).toISOString().slice(0, 16),
          location: session.location || '',
        });
      } else {
        // Default to next hour for new sessions
        const now = new Date();
        const nextHour = new Date(now.getFullYear(), now.getMonth(), now.getDate(), now.getHours() + 1, 0);
        const endTime = new Date(nextHour.getTime() + 60 * 60 * 1000); // 1 hour later

        setFormData({
          title: '',
          description: '',
          start: nextHour.toISOString().slice(0, 16),
          end: endTime.toISOString().slice(0, 16),
          location: '',
        });
      }
      setErrors({});
    }
  }, [isOpen, session]);

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.title.trim()) {
      newErrors.title = 'Title is required';
    }

    if (!formData.start) {
      newErrors.start = 'Start time is required';
    }

    if (!formData.end) {
      newErrors.end = 'End time is required';
    }

    if (formData.start && formData.end) {
      const start = new Date(formData.start);
      const end = new Date(formData.end);
      
      if (start >= end) {
        newErrors.end = 'End time must be after start time';
      }

      // Check minimum duration (15 minutes)
      const duration = end.getTime() - start.getTime();
      if (duration < 15 * 60 * 1000) {
        newErrors.end = 'Session must be at least 15 minutes long';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    setLoading(true);
    try {
      const data = {
        title: formData.title,
        description: formData.description,
        start: new Date(formData.start).toISOString(),
        end: new Date(formData.end).toISOString(),
        location: formData.location,
        eventId,
      };

      if (session?.id) {
        await api.calendar.update(session.id, data);
        toast('Session updated successfully');
      } else {
        await api.calendar.create(eventId, data);
        toast('Session created successfully');
      }
      
      onSuccess();
      onClose();
    } catch (error: any) {
      toast(error.message || (session?.id ? 'Failed to update session' : 'Failed to create session'));
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!session?.id || !confirm('Are you sure you want to delete this session?')) {
      return;
    }

    setLoading(true);
    try {
      await api.calendar.remove(session.id);
      toast('Session deleted successfully');
      onSuccess();
      onClose();
    } catch (error: any) {
      toast(error.message || 'Failed to delete session');
    } finally {
      setLoading(false);
    }
  };

  const handleFieldChange = (field: keyof SessionFormData, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    // Clear field error when user starts typing
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  const getDuration = () => {
    if (!formData.start || !formData.end) return '';
    
    const start = new Date(formData.start);
    const end = new Date(formData.end);
    const duration = end.getTime() - start.getTime();
    
    if (duration <= 0) return '';
    
    const hours = Math.floor(duration / (60 * 60 * 1000));
    const minutes = Math.floor((duration % (60 * 60 * 1000)) / (60 * 1000));
    
    const parts = [];
    if (hours > 0) parts.push(`${hours}h`);
    if (minutes > 0) parts.push(`${minutes}m`);
    
    return parts.length > 0 ? `Duration: ${parts.join(' ')}` : '';
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={session ? 'Edit Session' : 'Create New Session'}
      size="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Title */}
        <Input
          label="Title"
          value={formData.title}
          onChange={(e) => handleFieldChange('title', e.target.value)}
          error={errors.title}
          disabled={loading}
          placeholder="e.g., Opening Keynote, Workshop: React Hooks"
          required
        />

        {/* Description */}
        <Textarea
          label="Description"
          value={formData.description}
          onChange={(e) => handleFieldChange('description', e.target.value)}
          disabled={loading}
          placeholder="Describe what this session covers..."
          rows={3}
          helperText="Optional: Provide additional details about the session"
        />

        {/* Date and Time */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input
            label="Start Time"
            type="datetime-local"
            value={formData.start}
            onChange={(e) => handleFieldChange('start', e.target.value)}
            error={errors.start}
            disabled={loading}
            required
          />

          <Input
            label="End Time"
            type="datetime-local"
            value={formData.end}
            onChange={(e) => handleFieldChange('end', e.target.value)}
            error={errors.end}
            disabled={loading}
            required
          />
        </div>

        {/* Duration Display */}
        {getDuration() && (
          <div className="text-sm text-gray-600 bg-gray-50 p-3 rounded-lg">
            ⏱️ {getDuration()}
          </div>
        )}

        {/* Location */}
        <Input
          label="Location (optional)"
          value={formData.location}
          onChange={(e) => handleFieldChange('location', e.target.value)}
          disabled={loading}
          placeholder="e.g., Main Hall, Room A, Virtual"
        />

        {/* Preview */}
        {formData.title && formData.start && formData.end && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <h4 className="font-medium text-blue-900 mb-2">Preview</h4>
            <div className="text-sm text-blue-800">
              <div className="font-medium">{formData.title}</div>
              {formData.description && (
                <div className="mt-1 text-blue-700">{formData.description}</div>
              )}
              <div className="mt-2 space-y-1">
                <div>🗓️ {new Date(formData.start).toLocaleString()}</div>
                <div>🏁 {new Date(formData.end).toLocaleString()}</div>
                {formData.location && <div>📍 {formData.location}</div>}
              </div>
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="flex justify-between pt-4 border-t border-gray-200">
          <div>
            {session?.id && (
              <Button
                type="button"
                variant="danger"
                onClick={handleDelete}
                disabled={loading}
              >
                Delete Session
              </Button>
            )}
          </div>
          <div className="flex space-x-3">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              loading={loading}
              disabled={!formData.title.trim() || !formData.start || !formData.end}
            >
              {session ? 'Update Session' : 'Create Session'}
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  );
}