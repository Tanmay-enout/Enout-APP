'use client';

import { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { format, parseISO, isValid } from 'date-fns';
import Button from '../../lib/ui/Button';
import Input from '../../lib/ui/Input';
import Textarea from '../../lib/ui/Textarea';

interface QuickAddModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (sessionData: SessionData) => Promise<void>;
  defaultStart?: string;
  defaultEnd?: string;
  timezone?: string;
}

export interface SessionData {
  title: string;
  description?: string;
  location?: string;
  start: string;
  end: string;
}

export default function QuickAddModal({
  isOpen,
  onClose,
  onSave,
  defaultStart,
  defaultEnd,
  timezone = 'UTC'
}: QuickAddModalProps) {
  const [formData, setFormData] = useState<SessionData>({
    title: '',
    description: '',
    location: '',
    start: '',
    end: ''
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(false);

  // Initialize form with default values
  useEffect(() => {
    if (isOpen) {
      const start = defaultStart || new Date().toISOString();
      const end = defaultEnd || new Date(new Date().getTime() + 60 * 60 * 1000).toISOString(); // +1 hour
      
      setFormData({
        title: '',
        description: '',
        location: '',
        start,
        end
      });
      setErrors({});
    }
  }, [isOpen, defaultStart, defaultEnd]);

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
      const startDate = new Date(formData.start);
      const endDate = new Date(formData.end);
      
      if (!isValid(startDate)) {
        newErrors.start = 'Invalid start time';
      }
      
      if (!isValid(endDate)) {
        newErrors.end = 'Invalid end time';
      }
      
      if (isValid(startDate) && isValid(endDate) && endDate <= startDate) {
        newErrors.end = 'End time must be after start time';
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

    setIsLoading(true);
    try {
      await onSave(formData);
      onClose();
    } catch (error) {
      console.error('Failed to save session:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleInputChange = (field: keyof SessionData, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  const formatDateTimeLocal = (isoString: string): string => {
    try {
      const date = new Date(isoString);
      return format(date, "yyyy-MM-dd'T'HH:mm");
    } catch {
      return '';
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="flex min-h-screen items-center justify-center p-4">
        {/* Backdrop */}
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 transition-opacity"
          onClick={onClose}
        />
        
        {/* Modal */}
        <div className="relative w-full max-w-md bg-white rounded-xl shadow-xl">
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-gray-200">
            <h2 className="text-lg font-semibold text-gray-900">Quick Add Session</h2>
            <button
              onClick={onClose}
              className="p-2 rounded-md text-gray-400 hover:text-gray-600 hover:bg-gray-100"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            {/* Title */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Title *
              </label>
              <Input
                value={formData.title}
                onChange={(e) => handleInputChange('title', e.target.value)}
                placeholder="Session title"
                className={errors.title ? 'border-red-500' : ''}
              />
              {errors.title && (
                <p className="mt-1 text-sm text-red-600">{errors.title}</p>
              )}
            </div>

            {/* Start Time */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Start Time *
              </label>
              <Input
                type="datetime-local"
                value={formatDateTimeLocal(formData.start)}
                onChange={(e) => handleInputChange('start', new Date(e.target.value).toISOString())}
                className={errors.start ? 'border-red-500' : ''}
              />
              {errors.start && (
                <p className="mt-1 text-sm text-red-600">{errors.start}</p>
              )}
            </div>

            {/* End Time */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                End Time *
              </label>
              <Input
                type="datetime-local"
                value={formatDateTimeLocal(formData.end)}
                onChange={(e) => handleInputChange('end', new Date(e.target.value).toISOString())}
                className={errors.end ? 'border-red-500' : ''}
              />
              {errors.end && (
                <p className="mt-1 text-sm text-red-600">{errors.end}</p>
              )}
            </div>

            {/* Location */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Location
              </label>
              <Input
                value={formData.location}
                onChange={(e) => handleInputChange('location', e.target.value)}
                placeholder="Room, venue, or location"
              />
            </div>

            {/* Description */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Description
              </label>
              <Textarea
                value={formData.description}
                onChange={(e) => handleInputChange('description', e.target.value)}
                placeholder="Session description"
                rows={3}
              />
            </div>

            {/* Timezone Info */}
            <div className="text-sm text-gray-500">
              Times are in {timezone} timezone
            </div>

            {/* Actions */}
            <div className="flex space-x-3 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={onClose}
                className="flex-1"
                disabled={isLoading}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="flex-1"
                loading={isLoading}
                disabled={isLoading}
              >
                {isLoading ? 'Saving...' : 'Save Session'}
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
