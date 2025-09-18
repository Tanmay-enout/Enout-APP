'use client';

import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import Modal from '../../lib/ui/Modal';
import Button from '../../lib/ui/Button';
import Input from '../../lib/ui/Input';
import Textarea from '../../lib/ui/Textarea';
import Select from '../../lib/ui/Select';
import { Guest, CreateGuestData, UpdateGuestData, GuestStatus, GuestRSVP } from '../../lib/guestTypes';

const guestSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  email: z.string().email('Invalid email address'),
  company: z.string().optional(),
  role: z.string().optional(),
  tags: z.string().optional(),
  notes: z.string().optional(),
  status: z.enum(['invited', 'registered', 'checked_in', 'declined', 'pending']).optional(),
  rsvp: z.enum(['yes', 'no', 'maybe', 'pending']).optional(),
});

type GuestFormData = z.infer<typeof guestSchema>;

interface AddEditGuestModalProps {
  isOpen: boolean;
  onClose: () => void;
  guest?: Guest | null;
  onSave: (data: CreateGuestData | UpdateGuestData) => Promise<void>;
  loading?: boolean;
}

const STATUS_OPTIONS: { value: GuestStatus; label: string }[] = [
  { value: 'invited', label: 'Invited' },
  { value: 'registered', label: 'Registered' },
  { value: 'checked_in', label: 'Checked In' },
  { value: 'declined', label: 'Declined' },
  { value: 'pending', label: 'Pending' },
];

const RSVP_OPTIONS: { value: GuestRSVP; label: string }[] = [
  { value: 'pending', label: 'Pending' },
  { value: 'yes', label: 'Yes' },
  { value: 'no', label: 'No' },
  { value: 'maybe', label: 'Maybe' },
];

export default function AddEditGuestModal({
  isOpen,
  onClose,
  guest,
  onSave,
  loading = false,
}: AddEditGuestModalProps) {
  const isEditing = !!guest;
  
  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<GuestFormData>({
    resolver: zodResolver(guestSchema),
    defaultValues: {
      name: '',
      email: '',
      company: '',
      role: '',
      tags: '',
      notes: '',
      status: 'pending',
      rsvp: 'pending',
    },
  });

  const watchedTags = watch('tags');

  useEffect(() => {
    if (isOpen) {
      if (guest) {
        // Editing existing guest
        reset({
          name: guest.name,
          email: guest.email,
          company: guest.company || '',
          role: guest.role || '',
          tags: guest.tags?.join(', ') || '',
          notes: guest.notes || '',
          status: guest.status,
          rsvp: guest.rsvp || 'pending',
        });
      } else {
        // Creating new guest
        reset({
          name: '',
          email: '',
          company: '',
          role: '',
          tags: '',
          notes: '',
          status: 'pending',
          rsvp: 'pending',
        });
      }
    }
  }, [isOpen, guest, reset]);

  const onSubmit = async (data: GuestFormData) => {
    try {
      const tags = data.tags
        ? data.tags.split(',').map(tag => tag.trim()).filter(Boolean)
        : [];

      if (isEditing && guest) {
        const updateData: UpdateGuestData = {
          id: guest.id,
          name: data.name,
          email: data.email,
          company: data.company,
          role: data.role,
          tags,
          notes: data.notes,
          status: data.status || 'pending',
          rsvp: data.rsvp || 'pending',
        };
        await onSave(updateData);
      } else {
        const createData: CreateGuestData = {
          name: data.name,
          email: data.email,
          company: data.company,
          role: data.role,
          tags,
          notes: data.notes,
          status: data.status || 'pending',
          rsvp: data.rsvp || 'pending',
        };
        await onSave(createData);
      }
      onClose();
    } catch (error) {
      console.error('Error saving guest:', error);
      // Error handling is done in the parent component
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? 'Edit Guest' : 'Add New Guest'}
      size="lg"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* Basic Information */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Name *
            </label>
            <Input
              {...register('name')}
              placeholder="Full Name"
            />
            {errors.name && (
              <p className="mt-1 text-sm text-red-600">{errors.name.message}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Email Address *
            </label>
            <Input
              {...register('email')}
              type="email"
              placeholder="guest@example.com"
              disabled={isEditing} // Don't allow editing email for existing guests
            />
            {errors.email && (
              <p className="mt-1 text-sm text-red-600">{errors.email.message}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Company
            </label>
            <Input
              {...register('company')}
              placeholder="Company Name"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Role/Title
            </label>
            <Input
              {...register('role')}
              placeholder="e.g., CEO, Manager, Developer"
            />
          </div>
        </div>

        {/* Tags */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Tags
          </label>
          <Input
            {...register('tags')}
            placeholder="VIP, Speaker, Sponsor (comma-separated)"
          />
          <p className="mt-1 text-xs text-gray-500">
            Separate multiple tags with commas
          </p>
        </div>

        {/* Status Information */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Status
            </label>
            <Select
              {...register('status')}
              options={STATUS_OPTIONS}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              RSVP Status
            </label>
            <Select
              {...register('rsvp')}
              options={RSVP_OPTIONS}
            />
          </div>
        </div>

        {/* Notes */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Notes
          </label>
          <Textarea
            {...register('notes')}
            placeholder="Additional notes about this guest..."
            rows={3}
          />
        </div>

        {/* Form Actions */}
        <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={isSubmitting || loading}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            loading={isSubmitting || loading}
            disabled={isSubmitting || loading}
          >
            {isEditing ? 'Update Guest' : 'Add Guest'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
