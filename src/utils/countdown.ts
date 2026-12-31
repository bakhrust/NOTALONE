export interface CountdownParts {
  targetYear: number;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  totalMs: number;
  isNewYearDay: boolean;
}

/**
 * Computes time remaining until the next January 1st 00:00:00 local time.
 * On January 1st (first 24 hours after midnight), marks isNewYearDay = true
 * while counting down toward the following year if requested.
 */
export function getNewYearCountdown(now: Date): CountdownParts {
  const year = now.getFullYear();
  const isNewYearDay = now.getMonth() === 0 && now.getDate() === 1;
  const targetYear = year + 1;
  const target = new Date(targetYear, 0, 1, 0, 0, 0, 0);
  const diffMs = Math.max(0, target.getTime() - now.getTime());

  const totalSeconds = Math.floor(diffMs / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return {
    targetYear,
    days,
    hours,
    minutes,
    seconds,
    totalMs: diffMs,
    isNewYearDay,
  };
}

export function padTwo(value: number): string {
  return String(Math.max(0, Math.floor(value))).padStart(2, '0');
}

export function formatRelativeTime(timestampMs: number, nowMs: number = Date.now()): string {
  const diffSec = Math.max(0, Math.floor((nowMs - timestampMs) / 1000));
  if (diffSec < 45) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  return `${diffDays}d ago`;
}
