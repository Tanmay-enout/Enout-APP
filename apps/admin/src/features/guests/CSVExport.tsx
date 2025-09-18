'use client';

import { useState } from 'react';
import { Download, FileSpreadsheet } from 'lucide-react';
import { saveAs } from 'file-saver';
import Button from '../../lib/ui/Button';
import { Attendee } from '../../lib/types';

interface CSVExportProps {
  guests: Attendee[];
  selectedGuestIds?: string[];
  disabled?: boolean;
}

export default function CSVExport({ guests, selectedGuestIds, disabled = false }: CSVExportProps) {
  const [exporting, setExporting] = useState(false);

  const handleExport = async () => {
    setExporting(true);
    
    try {
      // Filter guests if specific IDs are selected
      const guestsToExport = selectedGuestIds 
        ? guests.filter(guest => selectedGuestIds.includes(guest.id))
        : guests;

      if (guestsToExport.length === 0) {
        alert('No guests to export');
        return;
      }

      // Define CSV headers
      const headers = [
        'Email',
        'First Name',
        'Last Name',
        'Company',
        'Role',
        'Tags',
        'Phone',
        'Country Code',
        'Invitation Status',
        'RSVP Status',
        'Check-in Status',
        'Notes',
        'Created At',
        'Updated At',
      ];

      // Convert guests to CSV rows
      const csvRows = guestsToExport.map(guest => [
        guest.inviteEmail || '',
        guest.firstName || '',
        guest.lastName || '',
        guest.company || '',
        guest.role || '',
        guest.tags?.join('; ') || '',
        guest.phone || '',
        guest.countryCode || '',
        guest.invitationStatus || '',
        guest.rsvpStatus || '',
        guest.checkInStatus || '',
        guest.notes || '',
        guest.createdAt ? new Date(guest.createdAt).toLocaleDateString() : '',
        guest.updatedAt ? new Date(guest.updatedAt).toLocaleDateString() : '',
      ]);

      // Create CSV content
      const csvContent = [
        headers.join(','),
        ...csvRows.map(row => 
          row.map(field => {
            // Escape fields that contain commas, quotes, or newlines
            const stringField = String(field || '');
            if (stringField.includes(',') || stringField.includes('"') || stringField.includes('\n')) {
              return `"${stringField.replace(/"/g, '""')}"`;
            }
            return stringField;
          }).join(',')
        ),
      ].join('\n');

      // Create and download file
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8' });
      const filename = selectedGuestIds 
        ? `guests_selected_${new Date().toISOString().split('T')[0]}.csv`
        : `guests_export_${new Date().toISOString().split('T')[0]}.csv`;
      
      saveAs(blob, filename);
      
      // Show success message
      alert(`Exported ${guestsToExport.length} guest${guestsToExport.length !== 1 ? 's' : ''} to CSV`);
    } catch (error) {
      console.error('Export error:', error);
      alert('Failed to export CSV. Please try again.');
    } finally {
      setExporting(false);
    }
  };

  const getExportLabel = () => {
    if (selectedGuestIds && selectedGuestIds.length > 0) {
      return `Export Selected (${selectedGuestIds.length})`;
    }
    return `Export All (${guests.length})`;
  };

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={handleExport}
      loading={exporting}
      disabled={disabled || exporting || guests.length === 0}
      className="flex items-center space-x-2"
    >
      <Download className="h-4 w-4" />
      <span>{getExportLabel()}</span>
    </Button>
  );
}
