/**
 * Pure projection helpers for the Scheduler calendar.
 *
 * The calendar is a read-only view over two independent sources:
 *  - declared recurring cadence from GET /schedule
 *  - observed post records from GET /posts
 *
 * Nothing here mutates a schedule. A declared slot is a projection, not a
 * scheduled post; an observed post is evidence from the backend, not a health
 * or publication claim. Invalid or timezone-ambiguous values are marked, never
 * silently shifted.
 */

export type CalendarView = 'month' | 'week' | 'agenda';
export type CalendarLayerFilter = 'all' | 'cadence' | 'posts';
export type CalendarPostStatusFilter = 'all' | 'scheduled' | 'pending' | 'published' | 'failed' | 'draft';
export type CalendarLayerState =
  | 'UNBOUND'
  | 'LOADING'
  | 'OBSERVED'
  | 'EMPTY'
  | 'STALE'
  | 'UNAVAILABLE'
  | 'ERROR';

export type CalendarEventStatus =
  | 'DECLARED'
  | 'AMBIGUOUS'
  | 'INVALID_TIME'
  | 'TIMEZONE_UNKNOWN'
  | 'DRAFT'
  | 'SCHEDULED'
  | 'QUEUED'
  | 'PENDING'
  | 'PUBLISHED'
  | 'FAILED'
  | 'UNKNOWN'
  | 'PREVIEW';

export type CalendarEventTone = 'content' | 'news' | 'post' | 'published' | 'failed' | 'warning' | 'preview';

export interface CadenceBrand {
  brand_id: string;
  brand_name?: string;
  timezone?: string | null;
  content_hours?: number[] | null;
  news_hours?: number[] | null;
  max_posts_per_day?: number | null;
  posts_today?: number | null;
}

export interface CalendarPost {
  id: string;
  title: string;
  channel: string;
  status: string;
  scheduledTime: string;
}

export interface SchedulerCalendarEvent {
  id: string;
  kind: 'cadence' | 'post' | 'preview';
  brandId: string | null;
  brandName: string | null;
  title: string;
  type: 'content' | 'news' | 'post';
  status: CalendarEventStatus;
  provenance: 'CADENCE_PROJECTION' | 'OBSERVED_POST' | 'PREVIEW_ONLY';
  instant: Date | null;
  dateKey: string;
  displayTime: string | null;
  brandLocalDate: string | null;
  brandLocalTime: string | null;
  brandTimeZone: string | null;
  postId?: string;
  channel?: string;
  warnings: string[];
}

export interface UnparsedPostTimestamp {
  postId: string;
  title: string;
  raw: string;
  reason: string;
  status: CalendarEventStatus;
}

export interface AdvisoryWindow {
  day: string;
  hour: number | null;
  score: number | null;
  confidence: number | null;
  isOptimal: boolean;
}

export interface BrandCap {
  brandId: string;
  brandName: string;
  cap: number | null;
  postsToday: number | null;
}

export interface DayCapacity {
  declaredSlots: number;
  scheduledPosts: number;
  publishedPosts: number;
  failedPosts: number;
  capTotal: number | null;
  capPartial: boolean;
  brandCaps: BrandCap[];
}

export interface MonthGrid {
  year: number;
  month: number;
  dates: string[];
  weeks: string[][];
  monthLabel: string;
}

export type ParsedScheduledTime =
  | { kind: 'instant'; date: Date; raw: string }
  | { kind: 'local'; dateKey: string; time: string; raw: string }
  | { kind: 'date-only'; dateKey: string; raw: string }
  | { kind: 'invalid'; reason: string; raw: string };

export interface ZonedTimeResult {
  date: Date | null;
  invalid: boolean;
  ambiguous: boolean;
  reason: string | null;
}

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const WEEKDAY_LABELS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
const dtfCache = new Map<string, Intl.DateTimeFormat>();
const timeZoneValidity = new Map<string, boolean>();

export function pad2(value: number): string {
  return String(Math.trunc(value)).padStart(2, '0');
}

export function isValidTimeZone(timeZone: string): boolean {
  if (!timeZone) return false;
  const cached = timeZoneValidity.get(timeZone);
  if (cached != null) return cached;
  try {
    new Intl.DateTimeFormat('en-US', { timeZone }).format(new Date());
    timeZoneValidity.set(timeZone, true);
    return true;
  } catch {
    timeZoneValidity.set(timeZone, false);
    return false;
  }
}

function formatterFor(timeZone: string): Intl.DateTimeFormat {
  const cached = dtfCache.get(timeZone);
  if (cached) return cached;
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hour12: false,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
  dtfCache.set(timeZone, formatter);
  return formatter;
}

function getZonedParts(date: Date, timeZone: string): { year: number; month: number; day: number; hour: number; minute: number; second: number } {
  const parts = formatterFor(timeZone).formatToParts(date);
  const map: Record<string, string> = {};
  for (const part of parts) map[part.type] = part.value;
  const rawHour = map.hour === '24' ? '00' : map.hour;
  return {
    year: Number(map.year),
    month: Number(map.month),
    day: Number(map.day),
    hour: Number(rawHour),
    minute: Number(map.minute),
    second: Number(map.second),
  };
}

function offsetMinutesAt(date: Date, timeZone: string): number {
  const parts = getZonedParts(date, timeZone);
  const asUTC = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second);
  return (asUTC - Math.floor(date.getTime() / 1000) * 1000) / 60000;
}

/**
 * Convert a civil local time in a named timezone to a UTC instant.
 * Returns invalid for a DST spring-forward gap and ambiguous for a fall-back
 * repeat. Ambiguous times resolve to the earlier occurrence and are marked.
 */
export function zonedTimeToUtc(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
  timeZone: string,
): ZonedTimeResult {
  if (!isValidTimeZone(timeZone)) {
    return { date: null, invalid: true, ambiguous: false, reason: 'INVALID_TIMEZONE' };
  }
  const target = Date.UTC(year, month - 1, day, hour, minute, 0, 0);
  const offsets = new Set<number>();
  for (const days of [-2, -1, 0, 1, 2]) {
    offsets.add(offsetMinutesAt(new Date(target + days * 86_400_000), timeZone));
  }
  const candidates = [...offsets]
    .map((offset) => new Date(target - offset * 60_000))
    .filter((candidate) => {
      const check = getZonedParts(candidate, timeZone);
      return check.year === year && check.month === month && check.day === day
        && check.hour === hour && check.minute === minute;
    })
    .filter((candidate, index, list) => list.findIndex((other) => other.getTime() === candidate.getTime()) === index)
    .sort((a, b) => a.getTime() - b.getTime());

  if (!candidates.length) {
    return { date: null, invalid: true, ambiguous: false, reason: 'NONEXISTENT_LOCAL_TIME' };
  }
  return {
    date: candidates[0],
    invalid: false,
    ambiguous: candidates.length > 1,
    reason: candidates.length > 1 ? 'AMBIGUOUS_LOCAL_TIME' : null,
  };
}

export function displayDateKey(instant: Date, timeZone: string): string | null {
  if (!isValidTimeZone(timeZone)) return null;
  const parts = getZonedParts(instant, timeZone);
  return `${parts.year}-${pad2(parts.month)}-${pad2(parts.day)}`;
}

export function displayTimeOf(instant: Date, timeZone: string): string | null {
  if (!isValidTimeZone(timeZone)) return null;
  const parts = getZonedParts(instant, timeZone);
  return `${pad2(parts.hour)}:${pad2(parts.minute)}`;
}

export function todayKeyInTimeZone(timeZone: string): string {
  return displayDateKey(new Date(), isValidTimeZone(timeZone) ? timeZone : 'UTC') ?? dateKeyFromUTC(new Date());
}

export function dateKeyFromUTC(date: Date): string {
  return `${date.getUTCFullYear()}-${pad2(date.getUTCMonth() + 1)}-${pad2(date.getUTCDate())}`;
}

export function isValidDateKey(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value || ''));
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

export function isValidTimeString(value: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(String(value || ''));
}

export function parseDateKeyUTC(dateKey: string): Date | null {
  if (!isValidDateKey(dateKey)) return null;
  const [year, month, day] = dateKey.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
}

export function startOfMonthKey(dateKey: string): string {
  const date = parseDateKeyUTC(dateKey) ?? new Date();
  return `${date.getUTCFullYear()}-${pad2(date.getUTCMonth() + 1)}-01`;
}

export function shiftMonthKey(anchorDateKey: string, delta: number): string {
  const anchor = parseDateKeyUTC(anchorDateKey) ?? new Date();
  const shifted = new Date(Date.UTC(anchor.getUTCFullYear(), anchor.getUTCMonth() + delta, 1, 12, 0, 0));
  return dateKeyFromUTC(shifted);
}

export function shiftDateKey(dateKey: string, days: number): string {
  const date = parseDateKeyUTC(dateKey) ?? new Date();
  date.setUTCDate(date.getUTCDate() + days);
  return dateKeyFromUTC(date);
}

export function buildMonthGrid(year: number, month: number, weekStartsOn: 0 | 1 = 1): MonthGrid {
  const safeMonth = Math.min(12, Math.max(1, Math.trunc(month)));
  const first = new Date(Date.UTC(year, safeMonth - 1, 1, 12, 0, 0));
  const offset = (first.getUTCDay() - weekStartsOn + 7) % 7;
  const start = new Date(first);
  start.setUTCDate(first.getUTCDate() - offset);
  const dates = Array.from({ length: 42 }, (_, index) => {
    const date = new Date(start);
    date.setUTCDate(start.getUTCDate() + index);
    return dateKeyFromUTC(date);
  });
  const weeks = Array.from({ length: 6 }, (_, index) => dates.slice(index * 7, index * 7 + 7));
  const monthLabel = new Intl.DateTimeFormat('en-GB', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(first);
  return { year, month: safeMonth, dates, weeks, monthLabel };
}

export function buildWeekDates(anchorDateKey: string, weekStartsOn: 0 | 1 = 1): string[] {
  const anchor = parseDateKeyUTC(anchorDateKey) ?? new Date();
  const offset = (anchor.getUTCDay() - weekStartsOn + 7) % 7;
  const start = new Date(anchor);
  start.setUTCDate(anchor.getUTCDate() - offset);
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(start);
    date.setUTCDate(start.getUTCDate() + index);
    return dateKeyFromUTC(date);
  });
}

export function getWeekdayLabels(weekStartsOn: 0 | 1 = 1): string[] {
  return Array.from({ length: 7 }, (_, index) => WEEKDAY_LABELS[(index + weekStartsOn) % 7]);
}

export function formatDateKeyLabel(dateKey: string, options: Intl.DateTimeFormatOptions = {}): string {
  const date = parseDateKeyUTC(dateKey);
  if (!date) return dateKey;
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: 'UTC',
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    ...options,
  }).format(date);
}

export function formatLongDateKey(dateKey: string): string {
  return formatDateKeyLabel(dateKey, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}

export function weekdayName(dateKey: string): string | null {
  const date = parseDateKeyUTC(dateKey);
  return date ? WEEKDAYS[date.getUTCDay()] : null;
}

export function parseScheduledTime(raw: unknown): ParsedScheduledTime {
  const value = String(raw ?? '').trim();
  if (!value || value === '—' || value === '-' || /^unknown$/i.test(value) || /^n\/?a$/i.test(value)) {
    return { kind: 'invalid', reason: 'EMPTY_OR_PLACEHOLDER', raw: value };
  }

  if (/^\d{10}$/.test(value)) {
    const date = new Date(Number(value) * 1000);
    return Number.isFinite(date.getTime())
      ? { kind: 'instant', date, raw: value }
      : { kind: 'invalid', reason: 'INVALID_EPOCH_SECONDS', raw: value };
  }
  if (/^\d{13}$/.test(value)) {
    const date = new Date(Number(value));
    return Number.isFinite(date.getTime())
      ? { kind: 'instant', date, raw: value }
      : { kind: 'invalid', reason: 'INVALID_EPOCH_MILLISECONDS', raw: value };
  }

  const withZone = /^(\d{4}-\d{2}-\d{2})[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?(Z|[+-]\d{2}:?\d{2})$/i.exec(value);
  if (withZone) {
    if (!isValidDateKey(withZone[1]) || !isValidTimeString(`${withZone[2]}:${withZone[3]}`)) {
      return { kind: 'invalid', reason: 'INVALID_ISO_COMPONENTS', raw: value };
    }
    const date = new Date(value.replace(' ', 'T'));
    return Number.isFinite(date.getTime())
      ? { kind: 'instant', date, raw: value }
      : { kind: 'invalid', reason: 'INVALID_ISO_TIMESTAMP', raw: value };
  }

  const local = /^(\d{4}-\d{2}-\d{2})[T ](\d{2}):(\d{2})(?::\d{2}(?:\.\d+)?)?$/.exec(value);
  if (local) {
    if (!isValidDateKey(local[1]) || !isValidTimeString(`${local[2]}:${local[3]}`)) {
      return { kind: 'invalid', reason: 'INVALID_LOCAL_COMPONENTS', raw: value };
    }
    return { kind: 'local', dateKey: local[1], time: `${local[2]}:${local[3]}`, raw: value };
  }

  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return isValidDateKey(value)
      ? { kind: 'date-only', dateKey: value, raw: value }
      : { kind: 'invalid', reason: 'INVALID_DATE_ONLY', raw: value };
  }

  return { kind: 'invalid', reason: 'UNRECOGNIZED_FORMAT', raw: value };
}

export function mapPostStatus(raw: unknown): CalendarEventStatus {
  const status = String(raw ?? '').toLowerCase();
  if (['published', 'live', 'sent'].includes(status)) return 'PUBLISHED';
  if (status === 'scheduled') return 'SCHEDULED';
  if (status === 'queued') return 'QUEUED';
  if (status === 'pending') return 'PENDING';
  if (status === 'draft') return 'DRAFT';
  if (['failed', 'error'].includes(status)) return 'FAILED';
  return 'UNKNOWN';
}

function normalizeHours(values: unknown): number[] {
  if (!Array.isArray(values)) return [];
  return values
    .map((value) => (typeof value === 'number' ? value : Number(value)))
    .filter((value) => Number.isInteger(value) && value >= 0 && value <= 23);
}

export function buildCadenceEvents(
  brands: CadenceBrand[],
  dates: string[],
  displayTimeZone: string,
): SchedulerCalendarEvent[] {
  const events: SchedulerCalendarEvent[] = [];
  const displayZoneValid = isValidTimeZone(displayTimeZone);

  for (const brand of brands) {
    const contentHours = new Set(normalizeHours(brand.content_hours));
    const newsHours = new Set(normalizeHours(brand.news_hours));
    const hours = [...new Set([...contentHours, ...newsHours])].sort((a, b) => a - b);
    if (!hours.length) continue;

    const brandTimeZone = brand.timezone || null;
    const brandZoneValid = Boolean(brandTimeZone && isValidTimeZone(brandTimeZone));

    for (const dateKey of dates) {
      const date = parseDateKeyUTC(dateKey);
      if (!date) continue;
      const year = date.getUTCFullYear();
      const month = date.getUTCMonth() + 1;
      const day = date.getUTCDate();

      for (const hour of hours) {
        const isContent = contentHours.has(hour);
        const isNews = newsHours.has(hour);
        const type: 'content' | 'news' = isNews && !isContent ? 'news' : 'content';
        const warnings: string[] = [];
        if (isContent && isNews) warnings.push('DUPLICATE_CONTENT_AND_NEWS_SLOT');
        const time = `${pad2(hour)}:00`;
        const base = {
          id: `cadence:${brand.brand_id}:${dateKey}:${time}:${type}`,
          kind: 'cadence' as const,
          brandId: brand.brand_id,
          brandName: brand.brand_name || brand.brand_id,
          title: `${brand.brand_name || brand.brand_id} ${type} slot`,
          type,
          provenance: 'CADENCE_PROJECTION' as const,
          brandLocalDate: dateKey,
          brandLocalTime: time,
          brandTimeZone,
        };

        if (!brandTimeZone || !brandZoneValid) {
          events.push({
            ...base,
            status: 'TIMEZONE_UNKNOWN',
            instant: null,
            dateKey,
            displayTime: time,
            warnings: [...warnings, 'BRAND_TIMEZONE_UNKNOWN_OR_INVALID'],
          });
          continue;
        }

        const zoned = zonedTimeToUtc(year, month, day, hour, 0, brandTimeZone);
        if (zoned.invalid || !zoned.date) {
          events.push({
            ...base,
            status: 'INVALID_TIME',
            instant: null,
            dateKey,
            displayTime: time,
            warnings: [...warnings, zoned.reason || 'NONEXISTENT_LOCAL_TIME'],
          });
          continue;
        }

        const displayDate = displayZoneValid ? displayDateKey(zoned.date, displayTimeZone) : null;
        const displayTime = displayZoneValid ? displayTimeOf(zoned.date, displayTimeZone) : null;
        if (!displayDate || !displayTime) {
          events.push({
            ...base,
            status: 'TIMEZONE_UNKNOWN',
            instant: zoned.date,
            dateKey,
            displayTime: time,
            warnings: [...warnings, 'DISPLAY_TIMEZONE_INVALID'],
          });
          continue;
        }

        events.push({
          ...base,
          status: zoned.ambiguous ? 'AMBIGUOUS' : 'DECLARED',
          instant: zoned.date,
          dateKey: displayDate,
          displayTime,
          warnings: zoned.ambiguous ? [...warnings, 'AMBIGUOUS_LOCAL_TIME'] : warnings,
        });
      }
    }
  }
  return events;
}

export function buildPostEvents(
  posts: CalendarPost[],
  displayTimeZone: string,
): { events: SchedulerCalendarEvent[]; unparsed: UnparsedPostTimestamp[] } {
  const events: SchedulerCalendarEvent[] = [];
  const unparsed: UnparsedPostTimestamp[] = [];
  const displayZoneValid = isValidTimeZone(displayTimeZone);

  for (const post of posts) {
    const status = mapPostStatus(post.status);
    const parsed = parseScheduledTime(post.scheduledTime);

    if (parsed.kind === 'invalid') {
      if (['SCHEDULED', 'QUEUED', 'PENDING'].includes(status)) {
        unparsed.push({
          postId: post.id,
          title: post.title,
          raw: parsed.raw,
          reason: parsed.reason,
          status,
        });
      }
      continue;
    }

    let dateKey: string | null = null;
    let displayTime: string | null = null;
    let instant: Date | null = null;
    const warnings: string[] = [];

    if (parsed.kind === 'instant') {
      instant = parsed.date;
      if (displayZoneValid) {
        dateKey = displayDateKey(instant, displayTimeZone);
        displayTime = displayTimeOf(instant, displayTimeZone);
      } else {
        dateKey = dateKeyFromUTC(instant);
        displayTime = `${pad2(instant.getUTCHours())}:${pad2(instant.getUTCMinutes())}`;
        warnings.push('DISPLAY_TIMEZONE_INVALID');
      }
    } else if (parsed.kind === 'local') {
      dateKey = parsed.dateKey;
      displayTime = parsed.time;
      warnings.push('TIMEZONE_UNKNOWN');
    } else {
      dateKey = parsed.dateKey;
      warnings.push('TIME_OF_DAY_UNKNOWN');
    }

    if (!dateKey) {
      unparsed.push({
        postId: post.id,
        title: post.title,
        raw: parsed.raw,
        reason: 'UNRESOLVED_DATE',
        status,
      });
      continue;
    }

    if (instant) {
      const now = Date.now();
      if (status === 'PUBLISHED' && instant.getTime() > now) warnings.push('PUBLISHED_STATUS_IN_FUTURE');
      if (['SCHEDULED', 'QUEUED', 'PENDING'].includes(status) && instant.getTime() < now) {
        warnings.push('SCHEDULED_TIME_IN_PAST');
      }
    }

    events.push({
      id: `post:${post.id}`,
      kind: 'post',
      brandId: null,
      brandName: null,
      title: post.title,
      type: 'post',
      status,
      provenance: 'OBSERVED_POST',
      instant,
      dateKey,
      displayTime,
      brandLocalDate: null,
      brandLocalTime: null,
      brandTimeZone: null,
      postId: post.id,
      channel: post.channel,
      warnings,
    });
  }

  return { events, unparsed };
}

export function indexEventsByDate(events: SchedulerCalendarEvent[]): Map<string, SchedulerCalendarEvent[]> {
  const index = new Map<string, SchedulerCalendarEvent[]>();
  for (const event of events) {
    const list = index.get(event.dateKey) ?? [];
    list.push(event);
    index.set(event.dateKey, list);
  }
  for (const list of index.values()) {
    list.sort((a, b) => {
      const rank = (event: SchedulerCalendarEvent) => (event.instant ? 0 : event.displayTime ? 1 : 2);
      const rankDiff = rank(a) - rank(b);
      if (rankDiff !== 0) return rankDiff;
      if (a.displayTime && b.displayTime && a.displayTime !== b.displayTime) {
        return a.displayTime.localeCompare(b.displayTime);
      }
      if (a.kind !== b.kind) return a.kind === 'cadence' ? -1 : 1;
      return (a.brandName || a.title).localeCompare(b.brandName || b.title);
    });
  }
  return index;
}

export function capacityForDay(
  dateKey: string,
  events: SchedulerCalendarEvent[],
  brands: CadenceBrand[],
): DayCapacity {
  const dayEvents = events.filter((event) => event.dateKey === dateKey);
  const declaredSlots = dayEvents.filter((event) => event.kind === 'cadence').length;
  const scheduledPosts = dayEvents.filter(
    (event) => event.kind === 'post' && ['SCHEDULED', 'QUEUED', 'PENDING'].includes(event.status),
  ).length;
  const publishedPosts = dayEvents.filter((event) => event.kind === 'post' && event.status === 'PUBLISHED').length;
  const failedPosts = dayEvents.filter((event) => event.kind === 'post' && event.status === 'FAILED').length;

  const brandCaps: BrandCap[] = brands.map((brand) => ({
    brandId: brand.brand_id,
    brandName: brand.brand_name || brand.brand_id,
    cap: typeof brand.max_posts_per_day === 'number' && Number.isFinite(brand.max_posts_per_day)
      ? brand.max_posts_per_day
      : null,
    postsToday: typeof brand.posts_today === 'number' && Number.isFinite(brand.posts_today)
      ? brand.posts_today
      : null,
  }));
  const knownCaps = brandCaps.filter((brand) => brand.cap != null);
  const capTotal = knownCaps.length
    ? knownCaps.reduce((total, brand) => total + (brand.cap as number), 0)
    : null;

  return {
    declaredSlots,
    scheduledPosts,
    publishedPosts,
    failedPosts,
    capTotal,
    capPartial: brandCaps.some((brand) => brand.cap == null),
    brandCaps,
  };
}

function asRecord(value: unknown): Record<string, any> | null {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, any>) : null;
}

export function asCalendarList(payload: unknown, keys: string[]): any[] | null {
  if (!payload) return null;
  if (Array.isArray(payload)) return payload;
  const record = asRecord(payload);
  if (!record) return null;
  for (const key of keys) {
    if (Array.isArray(record[key])) return record[key];
  }
  if (Array.isArray(record.data)) return record.data;
  const nested = asRecord(record.data);
  if (nested) {
    for (const key of keys) {
      if (Array.isArray(nested[key])) return nested[key];
    }
  }
  return null;
}

function numberOrNull(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim() !== '' && Number.isFinite(Number(value))) return Number(value);
  return null;
}

function parseHour(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) {
    const hour = Math.trunc(value);
    return hour >= 0 && hour <= 23 ? hour : null;
  }
  if (typeof value === 'string') {
    const match = /^(\d{1,2})(?::\d{2})?\s*(am|pm)?$/i.exec(value.trim());
    if (!match) return null;
    let hour = Number(match[1]);
    const suffix = match[2]?.toLowerCase();
    if (suffix === 'pm' && hour < 12) hour += 12;
    if (suffix === 'am' && hour === 12) hour = 0;
    return hour >= 0 && hour <= 23 ? hour : null;
  }
  return null;
}

export function parseAdvisoryWindows(payload: unknown): AdvisoryWindow[] {
  const list = asCalendarList(payload, ['items', 'data', 'slots', 'cells', 'times', 'windows']);
  if (!list) return [];
  return list
    .map((row) => {
      const record = asRecord(row);
      if (!record) return null;
      const day = String(record.day ?? record.weekday ?? record.day_of_week ?? record.date ?? '').trim();
      if (!day) return null;
      return {
        day,
        hour: parseHour(record.hour ?? record.hour_of_day ?? record.time ?? record.slot),
        score: numberOrNull(record.score ?? record.value ?? record.engagement_score ?? record.expected_engagement),
        confidence: numberOrNull(record.confidence ?? record.probability),
        isOptimal: record.isOptimal === true || record.is_optimal === true || record.optimal === true,
      } satisfies AdvisoryWindow;
    })
    .filter((window): window is AdvisoryWindow => Boolean(window));
}

export function advisoryForDate(dateKey: string, windows: AdvisoryWindow[]): AdvisoryWindow[] {
  const date = parseDateKeyUTC(dateKey);
  if (!date) return [];
  const weekday = date.getUTCDay();
  const full = WEEKDAYS[weekday];
  const short = full.slice(0, 3);
  return windows
    .filter((window) => {
      const day = window.day.trim();
      if (!day) return false;
      if (/^\d+$/.test(day)) return Number(day) === weekday;
      if (/^\d{4}-\d{2}-\d{2}$/.test(day)) return day === dateKey;
      const normalized = day.toLowerCase();
      return normalized === full.toLowerCase() || normalized === short.toLowerCase()
        || normalized.startsWith(short.toLowerCase());
    })
    .sort((a, b) => (b.score ?? -1) - (a.score ?? -1));
}

export function hasOptimalAdvisory(windows: AdvisoryWindow[]): boolean {
  return windows.some((window) => window.isOptimal);
}

export function eventTone(event: SchedulerCalendarEvent): CalendarEventTone {
  if (event.kind === 'preview') return 'preview';
  if (event.kind === 'cadence') return event.type === 'news' ? 'news' : 'content';
  if (event.status === 'PUBLISHED') return 'published';
  if (event.status === 'FAILED') return 'failed';
  if (['INVALID_TIME', 'TIMEZONE_UNKNOWN', 'AMBIGUOUS', 'PENDING'].includes(event.status)) return 'warning';
  return 'post';
}

export function eventStatusLabel(event: SchedulerCalendarEvent): string {
  if (event.status === 'PREVIEW') return 'PREVIEW · NOT SCHEDULED';
  if (event.status === 'INVALID_TIME') return 'INVALID';
  if (event.status === 'TIMEZONE_UNKNOWN') return 'TZ UNKNOWN';
  if (event.status === 'AMBIGUOUS') return 'AMBIGUOUS';
  if (event.kind === 'post' && !event.displayTime) return `${event.status} · TIME UNKNOWN`;
  return event.status;
}

export function warningLabel(code: string): string {
  switch (code) {
    case 'DUPLICATE_CONTENT_AND_NEWS_SLOT':
      return 'Declared as both content and news; one calendar slot is shown.';
    case 'AMBIGUOUS_LOCAL_TIME':
      return 'Ambiguous local time at DST fall-back; the earlier occurrence is used.';
    case 'NONEXISTENT_LOCAL_TIME':
      return 'Local time does not exist at DST spring-forward; not a valid instant.';
    case 'BRAND_TIMEZONE_UNKNOWN_OR_INVALID':
      return 'Brand timezone is unknown or invalid; this is not a valid instant.';
    case 'TIMEZONE_UNKNOWN':
      return 'Timestamp has no timezone offset; placed on its civil date but not treated as an instant.';
    case 'TIME_OF_DAY_UNKNOWN':
      return 'Date is present but time of day is unknown.';
    case 'DISPLAY_TIMEZONE_INVALID':
      return 'Display timezone is invalid; UTC is shown instead.';
    case 'PUBLISHED_STATUS_IN_FUTURE':
      return 'Status is published but the timestamp is in the future.';
    case 'SCHEDULED_TIME_IN_PAST':
      return 'Status is scheduled or queued but the timestamp is in the past.';
    case 'BRAND_REQUIRED':
      return 'Select an observed brand before previewing a schedule.';
    case 'DATE_INVALID':
      return 'Enter a valid calendar date.';
    case 'TIME_INVALID':
      return 'Enter a valid 24-hour time.';
    case 'BRAND_CAP_REACHED':
      return 'The brand daily cap reference is already reached for the current day.';
    case 'EXISTING_CADENCE_SLOT':
      return 'The selected brand already has a declared cadence slot at this date and time.';
    case 'PREVIEW_ONLY':
      return 'Preview only. No schedule is created or changed.';
    case 'NO_GOVERNED_SCHEDULE_COMMAND':
      return 'No governed scheduling command is advertised by the gateway.';
    default:
      return code;
  }
}

function icsEscape(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

function icsDate(date: Date): string {
  return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
}

function foldLine(line: string): string {
  if (line.length <= 75) return line;
  const chunks: string[] = [];
  let remaining = line;
  while (remaining.length > 75) {
    chunks.push(remaining.slice(0, 75));
    remaining = ` ${remaining.slice(75)}`;
  }
  chunks.push(remaining);
  return chunks.join('\r\n');
}

export function buildICS(
  events: SchedulerCalendarEvent[],
  options: { calendarName?: string; displayTimeZone: string; now?: Date },
): string {
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//KDO//Scheduler Projection//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${icsEscape(options.calendarName || 'KDO Schedule Projection')}`,
    `X-WR-TIMEZONE:${icsEscape(options.displayTimeZone)}`,
  ];
  const stamp = icsDate(options.now || new Date());

  for (const event of events) {
    if (event.kind === 'preview' || event.provenance === 'PREVIEW_ONLY') continue;
    if (!event.instant) continue;
    const end = new Date(event.instant.getTime() + 15 * 60 * 1000);
    const status = event.kind === 'cadence'
      ? 'TENTATIVE'
      : event.status === 'PUBLISHED'
        ? 'CONFIRMED'
        : event.status === 'FAILED'
          ? 'CANCELLED'
          : 'TENTATIVE';
    const summary = event.kind === 'cadence'
      ? `${event.brandName || event.brandId || 'KDO'} · ${event.type === 'news' ? 'News slot' : 'Content slot'}`
      : `${event.channel || 'Post'} · ${event.title}`;
    const description = [
      `Provenance: ${event.provenance}`,
      `Status: ${event.status}`,
      `Display timezone: ${options.displayTimeZone}`,
      event.brandLocalTime
        ? `Brand local time: ${event.brandLocalDate} ${event.brandLocalTime} ${event.brandTimeZone || 'timezone unknown'}`
        : null,
      event.postId ? `Post ID: ${event.postId}` : null,
      event.warnings.length ? `Warnings: ${event.warnings.join(', ')}` : null,
      'This calendar entry is a projection. It is not a publication or execution claim.',
    ].filter(Boolean).join('\n');

    lines.push(
      'BEGIN:VEVENT',
      `UID:${icsEscape(event.id.replace(/[^A-Za-z0-9._@-]/g, '-'))}@kdo.local`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${icsDate(event.instant)}`,
      `DTEND:${icsDate(end)}`,
      `SUMMARY:${icsEscape(summary)}`,
      `DESCRIPTION:${icsEscape(description)}`,
      `STATUS:${status}`,
      `X-KDO-PROVENANCE:${event.provenance}`,
      `X-KDO-STATUS:${event.status}`,
      'END:VEVENT',
    );
  }

  lines.push('END:VCALENDAR');
  return `${lines.map(foldLine).join('\r\n')}\r\n`;
}
