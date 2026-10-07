export function formatNumber(num: number): string {
  return new Intl.NumberFormat('en-US').format(num);
}

export function formatCompactNumber(num: number): string {
  return new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 }).format(num);
}

export function formatPercent(value: number, decimals = 1): string {
  return `${value.toFixed(decimals)}%`;
}

export function formatTimestamp(dateOrStr: string | Date): string {
  const d = typeof dateOrStr === 'string' ? new Date(dateOrStr) : dateOrStr;
  return d.toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

export function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB', 'PB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
}

/** Pure-projector helpers — never invent numbers. */

export function displayMetric(
  value: number | string | null | undefined,
  opts?: { fallback?: string; compact?: boolean; suffix?: string }
): string {
  const fallback = opts?.fallback ?? '—';
  if (value === null || value === undefined || value === '') return fallback;
  if (typeof value === 'string') return value;
  if (Number.isNaN(value)) return fallback;
  const formatted = opts?.compact ? formatCompactNumber(value) : formatNumber(value);
  return opts?.suffix ? `${formatted}${opts.suffix}` : formatted;
}

/** Format uptime seconds from backend into human readable. */
export function formatUptime(seconds: number | null | undefined): string {
  if (seconds === null || seconds === undefined || Number.isNaN(seconds) || seconds < 0) {
    return '—';
  }
  const s = Math.floor(seconds);
  const days = Math.floor(s / 86400);
  const hours = Math.floor((s % 86400) / 3600);
  const mins = Math.floor((s % 3600) / 60);
  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${mins}m`;
  if (mins > 0) return `${mins}m ${s % 60}s`;
  return `${s}s`;
}

/** True only when we have received at least one successful live payload. */
export function hasLiveData(flag: boolean | undefined): boolean {
  return Boolean(flag);
}
