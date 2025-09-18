import { saveAs } from 'file-saver';
import Papa from 'papaparse';
import { Guest, CreateGuestData, CSVImportData } from './guestTypes';

// CSV Template Headers
export const CSV_TEMPLATE_HEADERS = [
  'Name',
  'Email',
  'Company',
  'Role',
  'Tags',
  'Notes',
];

// Field mappings for CSV import
export const FIELD_MAPPINGS = {
  'Name': 'name',
  'Email': 'email',
  'Company': 'company',
  'Role': 'role',
  'Tags': 'tags',
  'Notes': 'notes',
} as const;

/**
 * Generate CSV template content
 */
export function generateCSVTemplate(): string {
  const headers = CSV_TEMPLATE_HEADERS.join(',');
  const exampleRow = 'John Doe,john@example.com,Acme Corp,Manager,"VIP,Speaker",Important guest';
  return `${headers}\n${exampleRow}`;
}

/**
 * Download CSV template
 */
export function downloadCSVTemplate(): void {
  const csvContent = generateCSVTemplate();
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8' });
  saveAs(blob, 'guest_import_template.csv');
}

/**
 * Parse CSV file and return structured data
 */
export function parseCSVFile(file: File): Promise<CSVImportData> {
  return new Promise((resolve, reject) => {
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        if (results.errors.length > 0) {
          reject(new Error(`CSV parsing errors: ${results.errors.map(e => e.message).join(', ')}`));
          return;
        }

        const headers = Object.keys(results.data[0] || {});
        const rows = results.data as Record<string, string>[];
        
        // Auto-map headers if they match our template
        const autoMapping: Record<string, string> = {};
        headers.forEach(header => {
          const cleanHeader = header.trim();
          if (FIELD_MAPPINGS[cleanHeader as keyof typeof FIELD_MAPPINGS]) {
            autoMapping[cleanHeader] = FIELD_MAPPINGS[cleanHeader as keyof typeof FIELD_MAPPINGS];
          }
        });

        resolve({
          headers,
          rows,
          mapping: autoMapping,
        });
      },
      error: (error) => {
        reject(new Error(`Failed to parse CSV: ${error.message}`));
      },
    });
  });
}

/**
 * Convert CSV data to guest creation data
 */
export function csvDataToGuests(csvData: CSVImportData): CreateGuestData[] {
  return csvData.rows.map(row => {
    const guest: CreateGuestData = {
      name: '',
      email: '',
      status: 'pending', // Default status
    };

    // Map CSV columns to guest fields
    Object.entries(csvData.mapping).forEach(([csvHeader, field]) => {
      const value = row[csvHeader]?.trim();
      if (value) {
        if (field === 'tags') {
          guest.tags = value.split(',').map(tag => tag.trim()).filter(Boolean);
        } else {
          (guest as any)[field] = value;
        }
      }
    });

    return guest;
  }).filter(guest => guest.name && guest.email); // Only include guests with name and email
}

/**
 * Export guests to CSV
 */
export function exportGuestsToCSV(guests: Guest[], filename?: string): void {
  const headers = [
    'Name',
    'Email',
    'Company',
    'Role',
    'Status',
    'RSVP',
    'Tags',
    'Notes',
    'Created At',
    'Updated At',
  ];

  const csvRows = guests.map(guest => [
    guest.name || '',
    guest.email || '',
    guest.company || '',
    guest.role || '',
    guest.status || '',
    guest.rsvp || '',
    guest.tags?.join('; ') || '',
    guest.notes || '',
    guest.createdAt ? new Date(guest.createdAt).toLocaleDateString() : '',
    guest.updatedAt ? new Date(guest.updatedAt).toLocaleDateString() : '',
  ]);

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

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8' });
  const finalFilename = filename || `guests_export_${new Date().toISOString().split('T')[0]}.csv`;
  saveAs(blob, finalFilename);
}

/**
 * Export guests to CSV (alias for consistency)
 */
export function exportGuestsToCsv(guests: Guest[], fileName: string): void {
  exportGuestsToCSV(guests, fileName);
}

/**
 * Parse guests CSV file
 */
export function parseGuestsCsv(file: File): Promise<Partial<Guest>[]> {
  return new Promise((resolve, reject) => {
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        if (results.errors.length > 0) {
          reject(new Error(`CSV parsing errors: ${results.errors.map(e => e.message).join(', ')}`));
          return;
        }

        const rows = results.data as Record<string, string>[];
        const guests: Partial<Guest>[] = rows.map(row => {
          const guest: Partial<Guest> = {
            name: row.name || row.Name || '',
            email: row.email || row.Email || '',
            company: row.company || row.Company || undefined,
            role: row.role || row.Role || undefined,
            notes: row.notes || row.Notes || undefined,
          };

          // Parse tags
          const tagsString = row.tags || row.Tags || '';
          if (tagsString) {
            guest.tags = tagsString.split(',').map(tag => tag.trim()).filter(Boolean);
          }

          // Parse status
          const statusString = row.status || row.Status || '';
          if (statusString && ['invited', 'registered', 'checked_in', 'declined', 'pending'].includes(statusString.toLowerCase())) {
            guest.status = statusString.toLowerCase() as any;
          }

          // Parse RSVP
          const rsvpString = row.rsvp || row.RSVP || '';
          if (rsvpString && ['yes', 'no', 'maybe', 'pending'].includes(rsvpString.toLowerCase())) {
            guest.rsvp = rsvpString.toLowerCase() as any;
          }

          return guest;
        }).filter(guest => guest.name && guest.email); // Only include guests with name and email

        resolve(guests);
      },
      error: (error) => {
        reject(new Error(`Failed to parse CSV: ${error.message}`));
      },
    });
  });
}

/**
 * Validate CSV data before import
 */
export function validateCSVData(csvData: CSVImportData): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  if (csvData.rows.length === 0) {
    errors.push('CSV file is empty');
    return { valid: false, errors };
  }

  // Check if required fields are mapped
  const mappedFields = Object.values(csvData.mapping);
  if (!mappedFields.includes('name')) {
    errors.push('Name field is required but not mapped');
  }
  if (!mappedFields.includes('email')) {
    errors.push('Email field is required but not mapped');
  }

  // Validate email addresses
  const emailIndex = Object.keys(csvData.mapping).find(key => csvData.mapping[key] === 'email');
  if (emailIndex) {
    const invalidEmails: string[] = [];
    csvData.rows.forEach((row, index) => {
      const email = row[emailIndex]?.trim();
      if (email && !isValidEmail(email)) {
        invalidEmails.push(`Row ${index + 2}: ${email}`);
      }
    });
    if (invalidEmails.length > 0) {
      errors.push(`Invalid email addresses: ${invalidEmails.slice(0, 5).join(', ')}${invalidEmails.length > 5 ? '...' : ''}`);
    }
  }

  return { valid: errors.length === 0, errors };
}

/**
 * Simple email validation
 */
function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}
