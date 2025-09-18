'use client';

import { useState, useRef, useCallback } from 'react';
import { Upload, Download, X, Check, AlertCircle, FileText } from 'lucide-react';
import Modal from '../../lib/ui/Modal';
import Button from '../../lib/ui/Button';
import Select from '../../lib/ui/Select';
import { CreateGuestData } from '../../lib/guestTypes';
import { parseCSVFile, csvDataToGuests, validateCSVData, downloadCSVTemplate, CSV_TEMPLATE_HEADERS, FIELD_MAPPINGS } from '../../lib/csvGuests';

interface CsvImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImport: (data: CreateGuestData[]) => Promise<void>;
  loading?: boolean;
}

export default function CsvImportModal({
  isOpen,
  onClose,
  onImport,
  loading = false,
}: CsvImportModalProps) {
  const [step, setStep] = useState<'upload' | 'map' | 'preview'>('upload');
  const [csvData, setCsvData] = useState<any>(null);
  const [mapping, setMapping] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<string[]>([]);
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const processFile = (file: File) => {
    if (!file.name.toLowerCase().endsWith('.csv')) {
      setErrors(['Please select a CSV file.']);
      return;
    }

    parseCSVFile(file)
      .then((data) => {
        setCsvData(data);
        setMapping(data.mapping);
        setErrors([]);
        setStep('map');
      })
      .catch((error) => {
        setErrors([error.message]);
      });
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    processFile(file);
  };

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    
    const files = Array.from(e.dataTransfer.files);
    const csvFile = files.find(file => file.name.toLowerCase().endsWith('.csv'));
    
    if (csvFile) {
      processFile(csvFile);
    } else {
      setErrors(['Please drop a CSV file.']);
    }
  }, []);

  const handleMappingChange = (csvHeader: string, field: string) => {
    setMapping(prev => ({
      ...prev,
      [csvHeader]: field,
    }));
  };

  const handlePreview = () => {
    if (!csvData) return;

    const updatedCsvData = { ...csvData, mapping };
    const validation = validateCSVData(updatedCsvData);
    
    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }

    setCsvData(updatedCsvData);
    setErrors([]);
    setStep('preview');
  };

  const handleImport = async () => {
    if (!csvData) return;

    try {
      const guestData = csvDataToGuests(csvData);
      await onImport(guestData);
      onClose();
      resetModal();
    } catch (error: any) {
      setErrors([`Import failed: ${error.message}`]);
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

            <div 
              className={`border-2 border-dashed rounded-xl p-8 transition-colors ${
                isDragOver 
                  ? 'border-blue-400 bg-blue-50' 
                  : 'border-gray-300 hover:border-gray-400'
              }`}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv"
                onChange={handleFileUpload}
                className="hidden"
              />
              <div className="text-center">
                <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-gray-100 mb-4">
                  <FileText className="h-6 w-6 text-gray-600" />
                </div>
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
                <p className="text-xs text-gray-400 mt-2">
                  Supports .csv files up to 10MB
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <Button
                variant="outline"
                onClick={downloadCSVTemplate}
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
              {csvData.headers.map((header: string) => (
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
                      Name
                    </th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                      Email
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
                  {csvData.rows.slice(0, 10).map((row: any, index: number) => {
                    const name = row[Object.keys(mapping).find(key => mapping[key] === 'name') || ''] || '';
                    const email = row[Object.keys(mapping).find(key => mapping[key] === 'email') || ''] || '';
                    const company = row[Object.keys(mapping).find(key => mapping[key] === 'company') || ''] || '';
                    const role = row[Object.keys(mapping).find(key => mapping[key] === 'role') || ''] || '';

                    return (
                      <tr key={index}>
                        <td className="px-4 py-2 text-sm text-gray-900">{name}</td>
                        <td className="px-4 py-2 text-sm text-gray-900">{email}</td>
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
