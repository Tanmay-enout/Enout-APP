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
import { Attendee, CreateGuestData, UpdateGuestData } from '../../lib/types';

const guestSchema = z.object({
  inviteEmail: z.string().email('Invalid email address'),
  firstName: z.string().optional(),
  lastName: z.string().optional(),
  company: z.string().optional(),
  role: z.string().optional(),
  tags: z.string().optional(),
  notes: z.string().optional(),
  countryCode: z.string().optional(),
  phone: z.string().optional(),
  invitationStatus: z.enum(['INVITED', 'ACCEPTED', 'DECLINED', 'PENDING']).optional(),
  rsvpStatus: z.enum(['PENDING', 'CONFIRMED', 'DECLINED', 'MAYBE']).optional(),
  checkInStatus: z.enum(['NOT_CHECKED_IN', 'CHECKED_IN']).optional(),
});

type GuestFormData = z.infer<typeof guestSchema>;

interface GuestEditorModalProps {
  isOpen: boolean;
  onClose: () => void;
  guest?: Attendee | null;
  onSave: (data: CreateGuestData | UpdateGuestData) => Promise<void>;
  loading?: boolean;
}

const STATUS_OPTIONS = [
  { value: 'INVITED', label: 'Invited' },
  { value: 'ACCEPTED', label: 'Accepted' },
  { value: 'DECLINED', label: 'Declined' },
  { value: 'PENDING', label: 'Pending' },
];

const RSVP_OPTIONS = [
  { value: 'PENDING', label: 'Pending' },
  { value: 'CONFIRMED', label: 'Confirmed' },
  { value: 'DECLINED', label: 'Declined' },
  { value: 'MAYBE', label: 'Maybe' },
];

const CHECK_IN_OPTIONS = [
  { value: 'NOT_CHECKED_IN', label: 'Not Checked In' },
  { value: 'CHECKED_IN', label: 'Checked In' },
];

const COUNTRY_CODE_OPTIONS = [
  { value: '+1', label: '+1 (US/Canada)' },
  { value: '+44', label: '+44 (UK)' },
  { value: '+33', label: '+33 (France)' },
  { value: '+49', label: '+49 (Germany)' },
  { value: '+81', label: '+81 (Japan)' },
  { value: '+86', label: '+86 (China)' },
  { value: '+91', label: '+91 (India)' },
  { value: '+61', label: '+61 (Australia)' },
];

export default function GuestEditorModal({
  isOpen,
  onClose,
  guest,
  onSave,
  loading = false,
}: GuestEditorModalProps) {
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
      inviteEmail: '',
      firstName: '',
      lastName: '',
      company: '',
      role: '',
      tags: '',
      notes: '',
      countryCode: '+1',
      phone: '',
      invitationStatus: 'PENDING',
      rsvpStatus: 'PENDING',
      checkInStatus: 'NOT_CHECKED_IN',
    },
  });

  const watchedTags = watch('tags');

  useEffect(() => {
    if (isOpen) {
      if (guest) {
        // Editing existing guest
        reset({
          inviteEmail: guest.inviteEmail,
          firstName: guest.firstName || '',
          lastName: guest.lastName || '',
          company: guest.company || '',
          role: guest.role || '',
          tags: guest.tags?.join(', ') || '',
          notes: guest.notes || '',
          countryCode: guest.countryCode || '+1',
          phone: guest.phone || '',
          invitationStatus: guest.invitationStatus,
          rsvpStatus: guest.rsvpStatus || 'PENDING',
          checkInStatus: guest.checkInStatus || 'NOT_CHECKED_IN',
        });
      } else {
        // Creating new guest
        reset({
          inviteEmail: '',
          firstName: '',
          lastName: '',
          company: '',
          role: '',
          tags: '',
          notes: '',
          countryCode: '+1',
          phone: '',
          invitationStatus: 'PENDING',
          rsvpStatus: 'PENDING',
          checkInStatus: 'NOT_CHECKED_IN',
        });
      }
    }
  }, [isOpen, guest, reset]);

  const onSubmit = async (data: GuestFormData) => {
    try {
      const tags = data.tags
        ? data.tags.split(',').map(tag => tag.trim()).filter(Boolean)
        : [];

      const guestData = {
        ...data,
        tags,
        ...(isEditing && { id: guest!.id }),
      };

      await onSave(guestData);
      onClose();
    } catch (error) {
      console.error('Error saving guest:', error);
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
              Email Address *
            </label>
            <Input
              {...register('inviteEmail')}
              type="email"
              placeholder="guest@example.com"
              disabled={isEditing} // Don't allow editing email for existing guests
            />
            {errors.inviteEmail && (
              <p className="mt-1 text-sm text-red-600">{errors.inviteEmail.message}</p>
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
              First Name
            </label>
            <Input
              {...register('firstName')}
              placeholder="First Name"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Last Name
            </label>
            <Input
              {...register('lastName')}
              placeholder="Last Name"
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
        </div>

        {/* Contact Information */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Country Code
            </label>
            <Select
              {...register('countryCode')}
              options={COUNTRY_CODE_OPTIONS}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Phone Number
            </label>
            <Input
              {...register('phone')}
              type="tel"
              placeholder="Phone Number"
            />
          </div>
        </div>

        {/* Status Information */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Invitation Status
            </label>
            <Select
              {...register('invitationStatus')}
              options={STATUS_OPTIONS}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              RSVP Status
            </label>
            <Select
              {...register('rsvpStatus')}
              options={RSVP_OPTIONS}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Check-in Status
            </label>
            <Select
              {...register('checkInStatus')}
              options={CHECK_IN_OPTIONS}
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
