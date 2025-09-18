'use client';

import { useState, useEffect, useCallback } from 'react';
import { Search, Filter, X } from 'lucide-react';
import Button from '../../lib/ui/Button';
import Input from '../../lib/ui/Input';
import Select from '../../lib/ui/Select';
import { GuestFilters as GuestFiltersType, GuestStatus, GuestRSVP } from '../../lib/guestTypes';

interface GuestFiltersProps {
  filters: GuestFiltersType;
  onFiltersChange: (filters: GuestFiltersType) => void;
  availableTags: string[];
  availableCompanies: string[];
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

export default function GuestFilters({
  filters,
  onFiltersChange,
  availableTags,
  availableCompanies,
}: GuestFiltersProps) {
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [searchValue, setSearchValue] = useState(filters.search);

  // Debounced search
  const debouncedSearch = useCallback(
    (() => {
      let timeoutId: NodeJS.Timeout;
      return (value: string) => {
        clearTimeout(timeoutId);
        timeoutId = setTimeout(() => {
          handleFilterChange('search', value);
        }, 300);
      };
    })(),
    []
  );

  useEffect(() => {
    debouncedSearch(searchValue);
  }, [searchValue, debouncedSearch]);

  const handleFilterChange = (key: keyof GuestFiltersType, value: any) => {
    onFiltersChange({
      ...filters,
      [key]: value,
    });
  };

  const handleMultiSelectChange = (key: 'status' | 'tags' | 'rsvp', value: string) => {
    const currentValues = filters[key] || [];
    const newValues = currentValues.includes(value as any)
      ? currentValues.filter(v => v !== value)
      : [...currentValues, value as any];
    
    handleFilterChange(key, newValues);
  };

  const clearFilters = () => {
    onFiltersChange({
      search: '',
      status: [],
      tags: [],
      rsvp: [],
      company: '',
    });
  };

  const hasActiveFilters = 
    filters.search ||
    filters.status.length > 0 ||
    filters.tags.length > 0 ||
    filters.rsvp.length > 0 ||
    filters.company;

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-4 space-y-4 shadow-sm">
      {/* Search and Basic Filters */}
      <div className="flex items-center space-x-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input
            placeholder="Search guests by name, email, or company..."
            value={searchValue}
            onChange={(e) => setSearchValue(e.target.value)}
            className="pl-10"
          />
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setShowAdvanced(!showAdvanced)}
          className="flex items-center space-x-2"
        >
          <Filter className="h-4 w-4" />
          <span>Filters</span>
          {hasActiveFilters && (
            <span className="bg-blue-100 text-blue-800 text-xs px-2 py-0.5 rounded-full">
              {[filters.status, filters.tags, filters.rsvp].flat().length + (filters.company ? 1 : 0)}
            </span>
          )}
        </Button>
        {hasActiveFilters && (
          <Button
            variant="ghost"
            size="sm"
            onClick={clearFilters}
            className="text-gray-500 hover:text-gray-700"
          >
            <X className="h-4 w-4 mr-1" />
            Clear
          </Button>
        )}
      </div>

      {/* Advanced Filters */}
      {showAdvanced && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 pt-4 border-t border-gray-200">
          {/* Status Filter */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Status
            </label>
            <div className="space-y-2">
              {STATUS_OPTIONS.map((option) => (
                <label key={option.value} className="flex items-center">
                  <input
                    type="checkbox"
                    checked={filters.status.includes(option.value)}
                    onChange={() => handleMultiSelectChange('status', option.value)}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span className="ml-2 text-sm text-gray-700">{option.label}</span>
                </label>
              ))}
            </div>
          </div>

          {/* RSVP Filter */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              RSVP
            </label>
            <div className="space-y-2">
              {RSVP_OPTIONS.map((option) => (
                <label key={option.value} className="flex items-center">
                  <input
                    type="checkbox"
                    checked={filters.rsvp.includes(option.value)}
                    onChange={() => handleMultiSelectChange('rsvp', option.value)}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span className="ml-2 text-sm text-gray-700">{option.label}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Tags Filter */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Tags
            </label>
            <div className="space-y-2 max-h-32 overflow-y-auto">
              {availableTags.length > 0 ? (
                availableTags.map((tag) => (
                  <label key={tag} className="flex items-center">
                    <input
                      type="checkbox"
                      checked={filters.tags.includes(tag)}
                      onChange={() => handleMultiSelectChange('tags', tag)}
                      className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span className="ml-2 text-sm text-gray-700">{tag}</span>
                  </label>
                ))
              ) : (
                <p className="text-sm text-gray-500">No tags available</p>
              )}
            </div>
          </div>

          {/* Company Filter */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Company
            </label>
            <Select
              value={filters.company}
              onChange={(e) => handleFilterChange('company', e.target.value)}
              options={[
                { value: '', label: 'All Companies' },
                ...availableCompanies.map(company => ({
                  value: company,
                  label: company,
                })),
              ]}
            />
          </div>
        </div>
      )}

      {/* Active Filters Display */}
      {hasActiveFilters && (
        <div className="flex flex-wrap gap-2 pt-2 border-t border-gray-200">
          {filters.search && (
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
              Search: {filters.search}
              <button
                onClick={() => handleFilterChange('search', '')}
                className="ml-1.5 inline-flex items-center justify-center w-4 h-4 rounded-full text-blue-400 hover:bg-blue-200 hover:text-blue-500"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          )}
          {filters.status.map((status) => (
            <span key={status} className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
              Status: {STATUS_OPTIONS.find(s => s.value === status)?.label}
              <button
                onClick={() => handleMultiSelectChange('status', status)}
                className="ml-1.5 inline-flex items-center justify-center w-4 h-4 rounded-full text-green-400 hover:bg-green-200 hover:text-green-500"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
          {filters.tags.map((tag) => (
            <span key={tag} className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-purple-100 text-purple-800">
              Tag: {tag}
              <button
                onClick={() => handleMultiSelectChange('tags', tag)}
                className="ml-1.5 inline-flex items-center justify-center w-4 h-4 rounded-full text-purple-400 hover:bg-purple-200 hover:text-purple-500"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
          {filters.rsvp.map((rsvp) => (
            <span key={rsvp} className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
              RSVP: {RSVP_OPTIONS.find(r => r.value === rsvp)?.label}
              <button
                onClick={() => handleMultiSelectChange('rsvp', rsvp)}
                className="ml-1.5 inline-flex items-center justify-center w-4 h-4 rounded-full text-yellow-400 hover:bg-yellow-200 hover:text-yellow-500"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
          {filters.company && (
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
              Company: {filters.company}
              <button
                onClick={() => handleFilterChange('company', '')}
                className="ml-1.5 inline-flex items-center justify-center w-4 h-4 rounded-full text-gray-400 hover:bg-gray-200 hover:text-gray-500"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          )}
        </div>
      )}
    </div>
  );
}
