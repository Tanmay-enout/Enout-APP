'use client';

import { useState, useRef } from 'react';
import Button from '../../lib/ui/Button';
import Input from '../../lib/ui/Input';
import Textarea from '../../lib/ui/Textarea';
import Badge from '../../lib/ui/Badge';
import { Event, Broadcast } from '../../lib/types';
import { toast } from 'react-hot-toast';
import { X, Upload, Paperclip, HelpCircle } from 'lucide-react';

interface SendMessageFormProps {
  event: Event | null;
  draft?: Broadcast | null;
  onSaveDraft: (data: any) => void;
  onSendMessage: (data: any) => void;
  onCancel?: () => void;
}

interface FileUpload {
  file: File;
  progress: number;
  id: string;
}

const TEMPLATE_VARS = [
  { key: '{{guest.name}}', description: 'Guest full name' },
  { key: '{{event.name}}', description: 'Event name' },
  { key: '{{event.startDate}}', description: 'Event start date' },
  { key: '{{event.endDate}}', description: 'Event end date' },
  { key: '{{event.timezone}}', description: 'Event timezone' },
];

const AUDIENCE_OPTIONS = [
  { value: 'all', label: 'All' },
  { value: 'invited', label: 'Invited' },
  { value: 'registered', label: 'Registered' },
  { value: 'checked-in', label: 'Checked-in' },
];

const TAG_OPTIONS = [
  'VIP', 'Speaker', 'Sponsor', 'Media', 'Staff', 'Volunteer'
];

const ROLE_OPTIONS = [
  'CEO', 'CTO', 'Manager', 'Developer', 'Designer', 'Marketing'
];

export default function SendMessageForm({ event, draft, onSaveDraft, onSendMessage, onCancel }: SendMessageFormProps) {
  const [formData, setFormData] = useState({
    subject: draft?.subject || '',
    message: draft?.body || '',
    audience: draft?.audience?.type || 'all',
    tags: draft?.audience?.tags || [],
    roles: draft?.audience?.roles || [],
    testEmail: '',
  });
  
  const [files, setFiles] = useState<FileUpload[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showTemplateVars, setShowTemplateVars] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleInputChange = (field: string, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  const handleTagToggle = (tag: string) => {
    setFormData(prev => ({
      ...prev,
      tags: prev.tags.includes(tag)
        ? prev.tags.filter(t => t !== tag)
        : [...prev.tags, tag]
    }));
  };

  const handleRoleToggle = (role: string) => {
    setFormData(prev => ({
      ...prev,
      roles: prev.roles.includes(role)
        ? prev.roles.filter(r => r !== role)
        : [...prev.roles, role]
    }));
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(event.target.files || []);
    
    // Validate file count
    if (files.length + selectedFiles.length > 5) {
      toast('Maximum 5 files allowed');
      return;
    }

    // Validate file size and type
    const validFiles = selectedFiles.filter(file => {
      const maxSize = 10 * 1024 * 1024; // 10MB
      const allowedTypes = [
        'application/pdf',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'image/png',
        'image/jpeg',
        'image/jpg'
      ];

      if (file.size > maxSize) {
        toast(`File ${file.name} is too large. Maximum size is 10MB.`);
        return false;
      }

      if (!allowedTypes.includes(file.type)) {
        toast(`File ${file.name} has an unsupported format.`);
        return false;
      }

      return true;
    });

    // Add valid files
    const newFiles = validFiles.map(file => ({
      file,
      progress: 0,
      id: Date.now().toString() + Math.random()
    }));

    setFiles(prev => [...prev, ...newFiles]);

    // Simulate upload progress
    newFiles.forEach(fileUpload => {
      const interval = setInterval(() => {
        setFiles(prev => prev.map(f => 
          f.id === fileUpload.id 
            ? { ...f, progress: Math.min(f.progress + 10, 100) }
            : f
        ));
      }, 100);

      setTimeout(() => clearInterval(interval), 1000);
    });
  };

  const removeFile = (fileId: string) => {
    setFiles(prev => prev.filter(f => f.id !== fileId));
  };

  const insertTemplateVar = (varKey: string) => {
    const textarea = document.getElementById('message') as HTMLTextAreaElement;
    if (textarea) {
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      const text = textarea.value;
      const before = text.substring(0, start);
      const after = text.substring(end, text.length);
      const newText = before + varKey + after;
      
      setFormData(prev => ({ ...prev, message: newText }));
      
      // Set cursor position after the inserted text
      setTimeout(() => {
        textarea.focus();
        textarea.setSelectionRange(start + varKey.length, start + varKey.length);
      }, 0);
    }
    setShowTemplateVars(false);
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.subject.trim()) {
      newErrors.subject = 'Subject is required';
    }

    if (!formData.message.trim()) {
      newErrors.message = 'Message is required';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSaveDraft = async () => {
    if (!validateForm()) return;

    setIsSubmitting(true);
    try {
      await onSaveDraft({
        ...formData,
        audience: {
          type: formData.audience,
          tags: formData.tags,
          roles: formData.roles
        },
        attachments: files.map(f => ({ name: f.file.name, url: URL.createObjectURL(f.file) }))
      });
      
      // Reset form only if not editing
      if (!draft) {
        setFormData({
          subject: '',
          message: '',
          audience: 'all',
          tags: [],
          roles: [],
          testEmail: '',
        });
        setFiles([]);
        setErrors({});
      }
    } catch (error) {
      toast.error('Failed to save draft');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSendMessage = async () => {
    if (!validateForm()) return;

    setIsSubmitting(true);
    try {
      await onSendMessage({
        ...formData,
        audience: {
          type: formData.audience,
          tags: formData.tags,
          roles: formData.roles
        },
        attachments: files.map(f => ({ name: f.file.name, url: URL.createObjectURL(f.file) }))
      });
      
      // Reset form only if not editing
      if (!draft) {
        setFormData({
          subject: '',
          message: '',
          audience: 'all',
          tags: [],
          roles: [],
          testEmail: '',
        });
        setFiles([]);
        setErrors({});
      }
    } catch (error) {
      toast.error('Failed to send message');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSendTest = async () => {
    if (!formData.testEmail.trim()) {
      toast('Please enter a test email address');
      return;
    }

    if (!formData.subject.trim() || !formData.message.trim()) {
      toast('Please fill in subject and message before sending test');
      return;
    }

    // Mock send test
    toast(`Test message sent to ${formData.testEmail}`);
  };

  // Calculate preview count (mock calculation)
  const getPreviewCount = () => {
    // This would normally query the backend for actual counts
    const baseCounts = {
      all: 150,
      invited: 120,
      registered: 100,
      'checked-in': 80
    };
    
    let count = baseCounts[formData.audience as keyof typeof baseCounts] || 0;
    
    // Apply tag/role filters (mock logic)
    if (formData.tags.length > 0) {
      count = Math.floor(count * 0.3); // Mock: tags reduce count
    }
    if (formData.roles.length > 0) {
      count = Math.floor(count * 0.2); // Mock: roles reduce count
    }
    
    return count;
  };

  return (
    <div className="p-6 space-y-6">
      {/* Subject */}
      <Input
        label="Subject"
        value={formData.subject}
        onChange={(e) => handleInputChange('subject', e.target.value)}
        error={errors.subject}
        placeholder="Enter message subject"
        required
      />

      {/* Message */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label className="block text-sm font-medium text-gray-700">
            Message <span className="text-red-500">*</span>
          </label>
          <button
            type="button"
            onClick={() => setShowTemplateVars(!showTemplateVars)}
            className="flex items-center space-x-1 text-sm text-blue-600 hover:text-blue-800"
          >
            <HelpCircle className="h-4 w-4" />
            <span>Template Variables</span>
          </button>
        </div>
        
        {showTemplateVars && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
            <p className="text-sm text-blue-800 mb-2">Available template variables:</p>
            <div className="flex flex-wrap gap-2">
              {TEMPLATE_VARS.map(({ key, description }) => (
                <button
                  key={key}
                  onClick={() => insertTemplateVar(key)}
                  className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded hover:bg-blue-200 transition-colors"
                  title={description}
                >
                  {key}
                </button>
              ))}
            </div>
          </div>
        )}
        
        <Textarea
          id="message"
          value={formData.message}
          onChange={(e) => handleInputChange('message', e.target.value)}
          error={errors.message}
          placeholder="Enter your message content..."
          rows={6}
        />
      </div>

      {/* Audience */}
      <div className="space-y-3">
        <label className="block text-sm font-medium text-gray-700">Audience</label>
        <div className="flex flex-wrap gap-2">
          {AUDIENCE_OPTIONS.map((option) => (
            <button
              key={option.value}
              onClick={() => handleInputChange('audience', option.value)}
              className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                formData.audience === option.value
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tags */}
      <div className="space-y-3">
        <label className="block text-sm font-medium text-gray-700">Tags (Optional)</label>
        <div className="flex flex-wrap gap-2">
          {TAG_OPTIONS.map((tag) => (
            <button
              key={tag}
              onClick={() => handleTagToggle(tag)}
              className={`px-3 py-1 rounded-full text-sm font-medium transition-colors ${
                formData.tags.includes(tag)
                  ? 'bg-orange-100 text-orange-800 border border-orange-300'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200 border border-gray-300'
              }`}
            >
              {tag}
            </button>
          ))}
        </div>
      </div>

      {/* Roles */}
      <div className="space-y-3">
        <label className="block text-sm font-medium text-gray-700">Roles (Optional)</label>
        <div className="flex flex-wrap gap-2">
          {ROLE_OPTIONS.map((role) => (
            <button
              key={role}
              onClick={() => handleRoleToggle(role)}
              className={`px-3 py-1 rounded-full text-sm font-medium transition-colors ${
                formData.roles.includes(role)
                  ? 'bg-green-100 text-green-800 border border-green-300'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200 border border-gray-300'
              }`}
            >
              {role}
            </button>
          ))}
        </div>
      </div>

      {/* Attachments */}
      <div className="space-y-3">
        <label className="block text-sm font-medium text-gray-700">Attachments</label>
        
        {/* File Upload Area */}
        <div
          className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-gray-400 transition-colors cursor-pointer"
          onClick={() => fileInputRef.current?.click()}
        >
          <Upload className="h-8 w-8 text-gray-400 mx-auto mb-2" />
          <p className="text-sm text-gray-600">
            Drag and drop files here, or click to select
          </p>
          <p className="text-xs text-gray-500 mt-1">
            Up to 5 files, max 10MB each. Supported: PDF, DOCX, XLSX, PNG, JPG
          </p>
        </div>
        
        <input
          ref={fileInputRef}
          type="file"
          multiple
          onChange={handleFileUpload}
          className="hidden"
          accept=".pdf,.docx,.xlsx,.png,.jpg,.jpeg"
        />

        {/* File List */}
        {files.length > 0 && (
          <div className="space-y-2">
            {files.map((fileUpload) => (
              <div key={fileUpload.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div className="flex items-center space-x-3">
                  <Paperclip className="h-4 w-4 text-gray-400" />
                  <div>
                    <p className="text-sm font-medium text-gray-900">{fileUpload.file.name}</p>
                    <p className="text-xs text-gray-500">
                      {(fileUpload.file.size / 1024 / 1024).toFixed(2)} MB
                    </p>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  {fileUpload.progress < 100 && (
                    <div className="w-16 bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                        style={{ width: `${fileUpload.progress}%` }}
                      />
                    </div>
                  )}
                  <button
                    onClick={() => removeFile(fileUpload.id)}
                    className="p-1 text-gray-400 hover:text-red-500 transition-colors"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Preview Count */}
      <div className="text-right">
        <p className="text-sm text-gray-500">
          Will be sent to approximately <span className="font-medium text-gray-900">{getPreviewCount()}</span> recipients
        </p>
      </div>

      {/* Send Test */}
      <div className="flex flex-col sm:flex-row sm:items-end space-y-3 sm:space-y-0 sm:space-x-3">
        <div className="flex-1">
          <Input
            label="Send test to"
            value={formData.testEmail}
            onChange={(e) => handleInputChange('testEmail', e.target.value)}
            placeholder="test@example.com"
          />
        </div>
        <Button
          variant="outline"
          onClick={handleSendTest}
          className="w-full sm:w-auto"
        >
          Send Test
        </Button>
      </div>

      {/* Actions */}
      <div className="flex flex-col sm:flex-row sm:justify-end space-y-3 sm:space-y-0 sm:space-x-3 pt-4 border-t border-gray-200">
        <Button
          variant="ghost"
          onClick={() => {
            if (onCancel) {
              onCancel();
            } else {
              setFormData({
                subject: '',
                message: '',
                audience: 'all',
                tags: [],
                roles: [],
                testEmail: '',
              });
              setFiles([]);
              setErrors({});
            }
          }}
          className="w-full sm:w-auto"
        >
          Cancel
        </Button>
        <Button
          variant="secondary"
          onClick={handleSaveDraft}
          loading={isSubmitting}
          disabled={!formData.subject.trim() || !formData.message.trim()}
          className="w-full sm:w-auto"
        >
          Save Draft
        </Button>
        <Button
          onClick={handleSendMessage}
          loading={isSubmitting}
          disabled={!formData.subject.trim() || !formData.message.trim()}
          className="w-full sm:w-auto"
        >
          Send Now
        </Button>
      </div>
    </div>
  );
}
