import { differenceInCalendarDays, format, isValid, parseISO } from 'date-fns';

export type DueTone = 'overdue' | 'soon' | 'normal' | 'none';

export interface DueInfo {
  label: string;
  tone: DueTone;
  daysDiff: number | null;
}

export function getDueInfo(dateStr: string, isDone = false): DueInfo {
  if (!dateStr) return { label: '', tone: 'none', daysDiff: null };
  const parsed = parseISO(dateStr);
  if (!isValid(parsed)) return { label: '', tone: 'none', daysDiff: null };

  const today = new Date();
  const days = differenceInCalendarDays(parsed, today);

  if (isDone) {
    return { label: format(parsed, 'MMM d'), tone: 'normal', daysDiff: days };
  }

  if (days < 0) {
    return {
      label: days === -1 ? 'Yesterday' : `${Math.abs(days)}d overdue`,
      tone: 'overdue',
      daysDiff: days,
    };
  }
  if (days === 0) {
    return { label: 'Today', tone: 'soon', daysDiff: 0 };
  }
  if (days === 1) {
    return { label: 'Tomorrow', tone: 'soon', daysDiff: 1 };
  }
  if (days <= 7) {
    return { label: format(parsed, 'EEE, MMM d'), tone: 'soon', daysDiff: days };
  }
  return { label: format(parsed, 'MMM d'), tone: 'normal', daysDiff: days };
}

export function formatShortDate(dateStr: string): string {
  if (!dateStr) return 'No target date';
  const parsed = parseISO(dateStr);
  if (!isValid(parsed)) return 'No target date';
  return format(parsed, 'MMM d, yyyy');
}
