/**
 * Find My Yojna — Date Formatting Utilities (format-date.ts)
 * Localized date displays, relative timestamps, and application deadline countdowns.
 */

/**
 * Formats an ISO date string into a clean localized Indian date format (e.g., "18 Feb 2026").
 */
export function formatDate(
  isoDate: string | null | undefined,
  options?: Intl.DateTimeFormatOptions
): string {
  if (!isoDate) return 'N/A';

  try {
    const date = new Date(isoDate);
    if (isNaN(date.getTime())) return 'Invalid date';

    const defaultOptions: Intl.DateTimeFormatOptions = {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      ...options,
    };

    return new Intl.DateTimeFormat('en-IN', defaultOptions).format(date);
  } catch {
    return 'Invalid date';
  }
}

/**
 * Formats a date with time included (e.g., "18 Feb 2026, 09:30 AM").
 */
export function formatDateTime(isoDate: string | null | undefined): string {
  return formatDate(isoDate, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

/**
 * Returns a human-friendly relative time string (e.g., "Just now", "3 hours ago", "Yesterday").
 */
export function formatRelativeTime(isoDate: string | null | undefined): string {
  if (!isoDate) return 'N/A';

  try {
    const date = new Date(isoDate);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffSecs = Math.round(diffMs / 1000);
    const diffMins = Math.round(diffSecs / 60);
    const diffHours = Math.round(diffMins / 60);
    const diffDays = Math.round(diffHours / 24);

    if (Math.abs(diffSecs) < 60) return 'Just now';
    if (Math.abs(diffMins) < 60) return `${diffMins} min${diffMins === 1 ? '' : 's'} ago`;
    if (Math.abs(diffHours) < 24) return `${diffHours} hour${diffHours === 1 ? '' : 's'} ago`;
    if (diffDays === 1) return 'Yesterday';
    if (diffDays === -1) return 'Tomorrow';
    if (Math.abs(diffDays) < 30) return `${diffDays} days ago`;

    return formatDate(isoDate);
  } catch {
    return 'N/A';
  }
}

/**
 * Calculates remaining days until deadline with formatted notice.
 */
export function formatDeadlineCountdown(
  deadlineDate: string | null | undefined
): {
  isExpired: boolean;
  daysRemaining: number;
  displayText: string;
} {
  if (!deadlineDate) {
    return {
      isExpired: false,
      daysRemaining: Infinity,
      displayText: 'Ongoing / No closing date',
    };
  }

  try {
    const deadline = new Date(deadlineDate);
    const now = new Date();
    const diffMs = deadline.getTime() - now.getTime();
    const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

    if (diffDays < 0) {
      return {
        isExpired: true,
        daysRemaining: diffDays,
        displayText: `Closed on ${formatDate(deadlineDate)}`,
      };
    }

    if (diffDays === 0) {
      return {
        isExpired: false,
        daysRemaining: 0,
        displayText: 'Closes today at 11:59 PM',
      };
    }

    if (diffDays === 1) {
      return {
        isExpired: false,
        daysRemaining: 1,
        displayText: '1 day remaining',
      };
    }

    return {
      isExpired: false,
      daysRemaining: diffDays,
      displayText: `${diffDays} days remaining`,
    };
  } catch {
    return {
      isExpired: false,
      daysRemaining: 0,
      displayText: 'Date unavailable',
    };
  }
}
