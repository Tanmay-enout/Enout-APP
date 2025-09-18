'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Button from '../../../../lib/ui/Button';
import Input from '../../../../lib/ui/Input';
import Textarea from '../../../../lib/ui/Textarea';
import Spinner from '../../../../lib/ui/Spinner';
import { Attendee, CreateBroadcastData, PresignResponse } from '../../../../lib/types';
import { api } from '../../../../lib/api';
import { toast } from '../../../../lib/use-toast';

interface Attachment {
  name: string;
  url: string;
  uploading?: boolean;
}

export default function NewBroadcastPage() {
  const [guests, setGuests] = useState<Attendee[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [selectedRecipients, setSelectedRecipients] = useState<Set<string>>(new Set());
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [formData, setFormData] = useState({
    subject: '',
    body: '',
  });
  const router = useRouter();

  useEffect(() => {
    loadGuests();
  }, []);

  const loadGuests = async () => {
    try {
      setLoading(true);
      const response = await api.guests.list();
      setGuests(response);
    } catch (error) {
      toast('Failed to load guests');
      console.error('Failed to load guests:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectRecipient = (guestId: string) => {
    const newSelected = new Set(selectedRecipients);
    if (newSelected.has(guestId)) {
      newSelected.delete(guestId);
    } else {
      newSelected.add(guestId);
    }
    setSelectedRecipients(newSelected);
  };

  const handleSelectAll = () => {
    if (selectedRecipients.size === guests.length) {
      setSelectedRecipients(new Set());
    } else {
      setSelectedRecipients(new Set(guests.map(g => g.id)));
    }
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    for (const file of Array.from(files)) {
      if (file.size > 10 * 1024 * 1024) { // 10MB limit
        toast(`File ${file.name} is too large (max 10MB)`);
        continue;
      }

      // Add to attachments list with uploading state
      const tempAttachment: Attachment = {
        name: file.name,
        url: '',
        uploading: true,
      };
      setAttachments(prev => [...prev, tempAttachment]);

      try {
        // Get presigned URL
        const presignResponse: PresignResponse = await api.broadcast.presign(
          file.name,
          file.type || 'application/octet-stream'
        );

        // Upload file to presigned URL
        const uploadResponse = await fetch(presignResponse.uploadUrl, {
          method: 'PUT',
          body: file,
          headers: {
            'Content-Type': file.type || 'application/octet-stream',
          },
        });

        if (!uploadResponse.ok) {
          throw new Error('Upload failed');
        }

        // Update attachment with final URL
        setAttachments(prev => 
          prev.map(att => 
            att.name === file.name && att.uploading
              ? { name: file.name, url: presignResponse.publicUrl }
              : att
          )
        );

        toast(`File ${file.name} uploaded successfully`);
      } catch (error) {
        // Remove failed upload from list
        setAttachments(prev => 
          prev.filter(att => !(att.name === file.name && att.uploading))
        );
        toast(`Failed to upload ${file.name}`);
        console.error('Upload error:', error);
      }
    }

    // Reset file input
    event.target.value = '';
  };

  const handleRemoveAttachment = (index: number) => {
    setAttachments(prev => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (selectedRecipients.size === 0) {
      toast('Please select at least one recipient');
      return;
    }

    if (!formData.subject.trim()) {
      toast('Please enter a subject');
      return;
    }

    if (!formData.body.trim()) {
      toast('Please enter a message body');
      return;
    }

    // Check if any files are still uploading
    const uploading = attachments.some(att => att.uploading);
    if (uploading) {
      toast('Please wait for all files to finish uploading');
      return;
    }

    setSubmitting(true);

    try {
      const broadcastData: CreateBroadcastData = {
        recipients: Array.from(selectedRecipients),
        subject: formData.subject,
        body: formData.body,
        attachments: attachments.filter(att => !att.uploading),
      };

      await api.broadcast.create(broadcastData);
      toast('Broadcast created successfully');
      router.push('/broadcast');
    } catch (error) {
      toast('Failed to create broadcast');
      console.error('Failed to create broadcast:', error);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center space-x-4">
        <Button 
          variant="outline" 
          onClick={() => router.back()}
        >
          ← Back
        </Button>
        <h1 className="text-2xl font-bold text-gray-900">New Broadcast</h1>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Recipients Selection */}
        <div className="bg-white p-6 rounded-lg shadow">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-medium text-gray-900">
              Recipients ({selectedRecipients.size} selected)
            </h2>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleSelectAll}
            >
              {selectedRecipients.size === guests.length ? 'Deselect All' : 'Select All'}
            </Button>
          </div>

          <div className="max-h-64 overflow-y-auto border rounded-lg">
            {guests.map(guest => (
              <label
                key={guest.id}
                className="flex items-center space-x-3 p-3 hover:bg-gray-50 cursor-pointer border-b last:border-b-0"
              >
                <input
                  type="checkbox"
                  checked={selectedRecipients.has(guest.id)}
                  onChange={() => handleSelectRecipient(guest.id)}
                  className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
                <div className="flex-1">
                  <div className="font-medium">
                    {guest.firstName} {guest.lastName}
                  </div>
                  <div className="text-sm text-gray-500">{guest.inviteEmail}</div>
                </div>
                <div className="text-sm text-gray-400">
                  {guest.invitationStatus}
                </div>
              </label>
            ))}
          </div>
        </div>

        {/* Message Content */}
        <div className="bg-white p-6 rounded-lg shadow space-y-4">
          <h2 className="text-lg font-medium text-gray-900">Message Content</h2>
          
          <Input
            label="Subject"
            value={formData.subject}
            onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
            placeholder="Enter broadcast subject"
            required
            disabled={submitting}
          />
          
          <Textarea
            label="Message Body"
            value={formData.body}
            onChange={(e) => setFormData({ ...formData, body: e.target.value })}
            placeholder="Enter your message here..."
            rows={8}
            required
            disabled={submitting}
          />
        </div>

        {/* Attachments */}
        <div className="bg-white p-6 rounded-lg shadow space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-lg font-medium text-gray-900">Attachments</h2>
            <div>
              <input
                type="file"
                multiple
                onChange={handleFileUpload}
                className="hidden"
                id="file-upload"
                disabled={submitting}
              />
              <label htmlFor="file-upload">
                <Button type="button" variant="outline" size="sm" disabled={submitting}>
                  Add Files
                </Button>
              </label>
            </div>
          </div>

          {attachments.length > 0 && (
            <div className="space-y-2">
              {attachments.map((attachment, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                >
                  <div className="flex items-center space-x-3">
                    <div className="text-2xl">📎</div>
                    <div>
                      <div className="font-medium">{attachment.name}</div>
                      {attachment.uploading && (
                        <div className="text-sm text-blue-600">Uploading...</div>
                      )}
                    </div>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="danger"
                    onClick={() => handleRemoveAttachment(index)}
                    disabled={attachment.uploading || submitting}
                  >
                    Remove
                  </Button>
                </div>
              ))}
            </div>
          )}

          <div className="text-sm text-gray-500">
            Maximum file size: 10MB per file
          </div>
        </div>

        {/* Actions */}
        <div className="flex justify-end space-x-3">
          <Button
            type="button"
            variant="outline"
            onClick={() => router.back()}
            disabled={submitting}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            loading={submitting}
            disabled={selectedRecipients.size === 0 || attachments.some(att => att.uploading)}
          >
            Send Broadcast
          </Button>
        </div>
      </form>
    </div>
  );
}