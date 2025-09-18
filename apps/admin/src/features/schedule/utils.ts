import { addMinutes, isAfter, isBefore, isWithinInterval, parseISO } from 'date-fns';
import type { Event } from '../../lib/types';

export type EventStatus = 'In Progress' | 'Complete' | 'Pending';

export function computeStatus(e: Event, now = new Date()): EventStatus {
  const start = parseISO(e.startDate);
  const end = parseISO(e.endDate);
  if (isWithinInterval(now, { start, end: addMinutes(end, 1) })) return 'In Progress';
  if (isAfter(now, end)) return 'Complete';
  return 'Pending';
}

export const statusClasses: Record<EventStatus, string> = {
  'In Progress': 'bg-purple-100 text-purple-800',
  'Complete': 'bg-green-100 text-green-800',
  'Pending': 'bg-yellow-100 text-yellow-800',
};
