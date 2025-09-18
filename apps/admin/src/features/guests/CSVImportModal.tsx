'use client';

import { useState, useRef } from 'react';
import { Upload, Download, X, Check, AlertCircle } from 'lucide-react';
import Papa from 'papaparse';
import Modal from '../../lib/ui/Modal';
import Button from '../../lib/ui/Button';
import Select from '../../lib/ui/Select';
import { CSVImportData, CreateGuestData } from '../../lib/types';

interface CSVImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImport: (data: CreateGuestData[]) => Promise<void>;
  loading?: boolean;
}

const CSV_TEMPLATE_HEADERS = [
  'Email',
  'First Name',
  'Last Name',
  'Company',
  'Role',
  'Tags',
  'Phone',
  'Country Code',
  'Notes',
];

const FIELD_MAPPINGS = {
  'Email': 'inviteEmail',
  'First Name': 'firstName',
  'Last Name': 'lastName',
  'Company': 'company',
  'Role': 'role',
  'Tags': 'tags',
  'Phone': 'phone',
  'Country Code': 'countryCode',
  'Notes': 'notes',
};

export default function CSVImportModal({
  isOpen,
  onClose,
  onImport,
  loading = false,
}: CSVImportModalProps) {
  const [step, setStep] = useState<'upload' | 'map' | 'preview'>('upload');
  const [csvData, setCsvData] = useState<CSVImportData | null>(null);
  const [mapping, setMapping] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.name.toLowerCase().endsWith('.csv')) {
      setErrors(['Please select a CSV file.']);
      return;
    }

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        if (results.errors.length > 0) {
          setErrors(results.errors.map(error => error.message));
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

        setCsvData({ headers, rows, mapping: autoMapping });
        setMapping(autoMapping);
        setErrors([]);
        setStep('map');
      },
      error: (error) => {
        setErrors([`Failed to parse CSV: ${error.message}`]);
      },
    });
  };

  const handleMappingChange = (csvHeader: string, field: string) => {
    setMapping(prev => ({
      ...prev,
      [csvHeader]: field,
    }));
  };

  const handlePreview = () => {
    if (!csvData) return;

    const updatedCsvData = { ...csvData, mapping };
    setCsvData(updatedCsvData);
    setStep('preview');
  };

  const handleImport = async () => {
    if (!csvData) return;

    try {
      const guestData: CreateGuestData[] = csvData.rows.map(row => {
        const guest: CreateGuestData = {
          inviteEmail: '',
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
      }).filter(guest => guest.inviteEmail); // Only include guests with email

      await onImport(guestData);
      onClose();
      resetModal();
    } catch (error) {
      setErrors([`Import failed: ${error instanceof Error ? error.message : 'Unknown error'}`]);
    }
  };

  const resetModal = () => {
    setStep('upload');
    setCsvData(null);
    setMapping({});
    setErrors([]);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleClose = () => {
    onClose();
    resetModal();
  };

  const downloadTemplate = () => {
    const csvContent = CSV_TEMPLATE_HEADERS.join(',') + '\n' +
      'example@company.com,John,Doe,Acme Corp,Manager,"VIP,Speaker",+1234567890,+1,Important guest';
    
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'guest_import_template.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Import Guests from CSV"
      size="xl"
    >
      <div className="space-y-6">
        {/* Step 1: Upload */}
        {step === 'upload' && (
          <div className="space-y-4">
            <div className="text-center">
              <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-blue-100">
                <Upload className="h-6 w-6 text-blue-600" />
              </div>
              <h3 className="mt-2 text-sm font-medium text-gray-900">Upload CSV File</h3>
              <p className="mt-1 text-sm text-gray-500">
                Select a CSV file containing guest information
              </p>
            </div>

            <div className="border-2 border-dashed border-gray-300 rounded-lg p-6">
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv"
                onChange={handleFileUpload}
                className="hidden"
              />
              <div className="text-center">
                <Button
                  variant="outline"
                  onClick={() => fileInputRef.current?.click()}
                  className="mb-4"
                >
                  <Upload className="h-4 w-4 mr-2" />
                  Choose CSV File
                </Button>
                <p className="text-sm text-gray-500">
                  or drag and drop your CSV file here
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <Button
                variant="outline"
                onClick={downloadTemplate}
                className="flex items-center space-x-2"
              >
                <Download className="h-4 w-4" />
                <span>Download Template</span>
              </Button>
            </div>
          </div>
        )}

        {/* Step 2: Map Fields */}
        {step === 'map' && csvData && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-medium text-gray-900">Map CSV Columns</h3>
              <span className="text-sm text-gray-500">
                {csvData.rows.length} rows found
              </span>
            </div>

            <div className="space-y-3">
              {csvData.headers.map((header) => (
                <div key={header} className="flex items-center space-x-4">
                  <div className="w-1/3">
                    <label className="block text-sm font-medium text-gray-700">
                      CSV Column: {header}
                    </label>
                  </div>
                  <div className="w-2/3">
                    <Select
                      value={mapping[header] || ''}
                      onChange={(e) => handleMappingChange(header, e.target.value)}
                      options={[
                        { value: '', label: 'Skip this column' },
                        ...Object.entries(FIELD_MAPPINGS).map(([label, value]) => ({
                          value,
                          label,
                        })),
                      ]}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="flex justify-end space-x-3">
              <Button variant="outline" onClick={() => setStep('upload')}>
                Back
              </Button>
              <Button onClick={handlePreview}>
                Preview Import
              </Button>
            </div>
          </div>
        )}

        {/* Step 3: Preview */}
        {step === 'preview' && csvData && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-medium text-gray-900">Preview Import</h3>
              <span className="text-sm text-gray-500">
                {csvData.rows.length} guests will be imported
              </span>
            </div>

            <div className="max-h-64 overflow-y-auto border border-gray-200 rounded-lg">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                      Email
                    </th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                      Name
                    </th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                      Company
                    </th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                      Role
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {csvData.rows.slice(0, 10).map((row, index) => {
                    const email = row[Object.keys(mapping).find(key => mapping[key] === 'inviteEmail') || ''] || '';
                    const firstName = row[Object.keys(mapping).find(key => mapping[key] === 'firstName') || ''] || '';
                    const lastName = row[Object.keys(mapping).find(key => mapping[key] === 'lastName') || ''] || '';
                    const company = row[Object.keys(mapping).find(key => mapping[key] === 'company') || ''] || '';
                    const role = row[Object.keys(mapping).find(key => mapping[key] === 'role') || ''] || '';

                    return (
                      <tr key={index}>
                        <td className="px-4 py-2 text-sm text-gray-900">{email}</td>
                        <td className="px-4 py-2 text-sm text-gray-900">
                          {firstName && lastName ? `${firstName} ${lastName}` : firstName || lastName || '-'}
                        </td>
                        <td className="px-4 py-2 text-sm text-gray-900">{company || '-'}</td>
                        <td className="px-4 py-2 text-sm text-gray-900">{role || '-'}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {csvData.rows.length > 10 && (
                <div className="px-4 py-2 text-sm text-gray-500 text-center bg-gray-50">
                  ... and {csvData.rows.length - 10} more rows
                </div>
              )}
            </div>

            <div className="flex justify-end space-x-3">
              <Button variant="outline" onClick={() => setStep('map')}>
                Back
              </Button>
              <Button onClick={handleImport} loading={loading}>
                Import {csvData.rows.length} Guests
              </Button>
            </div>
          </div>
        )}

        {/* Errors */}
        {errors.length > 0 && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
            <div className="flex">
              <AlertCircle className="h-5 w-5 text-red-400" />
              <div className="ml-3">
                <h3 className="text-sm font-medium text-red-800">Import Errors</h3>
                <div className="mt-2 text-sm text-red-700">
                  <ul className="list-disc list-inside space-y-1">
                    {errors.map((error, index) => (
                      <li key={index}>{error}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
