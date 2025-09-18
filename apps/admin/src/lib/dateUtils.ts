/**
 * Date utility functions for handling timezone-aware date formatting
 */

export const formatDate = (dateString: string, timezone?: string): string => {
  const date = new Date(dateString);
  
  if (!timezone || timezone === 'UTC') {
    return date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  }

  try {
    // Try to format with timezone
    const options: Intl.DateTimeFormatOptions = {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      timeZone: timezone
    };
    
    return date.toLocaleString('en-US', options);
  } catch (error) {
    // Fallback to UTC if timezone is invalid
    console.warn(`Invalid timezone: ${timezone}, falling back to UTC`);
    return date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  }
};

export const formatDateOnly = (dateString: string, timezone?: string): string => {
  const date = new Date(dateString);
  
  if (!timezone || timezone === 'UTC') {
    return date.toLocaleDateString();
  }

  try {
    const options: Intl.DateTimeFormatOptions = {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      timeZone: timezone
    };
    
    return date.toLocaleDateString('en-US', options);
  } catch (error) {
    console.warn(`Invalid timezone: ${timezone}, falling back to UTC`);
    return date.toLocaleDateString();
  }
};

export const formatTimeOnly = (dateString: string, timezone?: string): string => {
  const date = new Date(dateString);
  
  if (!timezone || timezone === 'UTC') {
    return date.toLocaleTimeString([], { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  }

  try {
    const options: Intl.DateTimeFormatOptions = {
      hour: '2-digit',
      minute: '2-digit',
      timeZone: timezone
    };
    
    return date.toLocaleTimeString('en-US', options);
  } catch (error) {
    console.warn(`Invalid timezone: ${timezone}, falling back to UTC`);
    return date.toLocaleTimeString([], { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  }
};

export const formatRelativeTime = (dateString: string, timezone?: string): string => {
  const date = new Date(dateString);
  const now = new Date();
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

  if (diffInSeconds < 60) {
    return 'Just now';
  } else if (diffInSeconds < 3600) {
    const minutes = Math.floor(diffInSeconds / 60);
    return `${minutes} minute${minutes > 1 ? 's' : ''} ago`;
  } else if (diffInSeconds < 86400) {
    const hours = Math.floor(diffInSeconds / 3600);
    return `${hours} hour${hours > 1 ? 's' : ''} ago`;
  } else if (diffInSeconds < 2592000) {
    const days = Math.floor(diffInSeconds / 86400);
    return `${days} day${days > 1 ? 's' : ''} ago`;
  } else {
    return formatDate(dateString, timezone);
  }
};

export const isValidTimezone = (timezone: string): boolean => {
  try {
    Intl.DateTimeFormat(undefined, { timeZone: timezone });
    return true;
  } catch (error) {
    return false;
  }
};

export const getTimezoneOffset = (timezone: string): string => {
  try {
    const now = new Date();
    const utc = new Date(now.getTime() + (now.getTimezoneOffset() * 60000));
    const target = new Date(utc.toLocaleString('en-US', { timeZone: timezone }));
    const offset = (target.getTime() - utc.getTime()) / (1000 * 60 * 60);
    
    if (offset === 0) return 'UTC';
    if (offset > 0) return `UTC+${offset}`;
    return `UTC${offset}`;
  } catch (error) {
    return 'UTC';
  }
};
