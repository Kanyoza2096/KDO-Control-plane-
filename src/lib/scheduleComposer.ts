import {
  advisoryForDate,
  isValidTimeZone,
  todayKeyInTimeZone,
  zonedTimeToUtc,
  type AdvisoryWindow,
  type CadenceBrand,
  type SchedulerCalendarEvent,
} from './schedulerCalendar';

/**
 * Read-only schedule preview. It validates a candidate slot against the
 * authoritative cadence snapshot and the same timezone rules as the calendar.
 * It never dispatches a command, calls an API, or claims admission.
 */

export type ScheduleKind = 'content' | 'news';
export type SchedulePreviewState = 'VALID' | 'INVALID' | 'UNKNOWN';
export type ScheduleCommandGateState = 'ADVERTISED' | 'UNAVAILABLE';

export interface ScheduleCommandGate {
  state: ScheduleCommandGateState;
  reason: string;
  requiredContract: string[];
  advertisedCommand: string | null;
}

export interface SchedulePreviewBlocker {
  code: string;
  message: string;
  severity: 'blocker' | 'warning';
}

export interface SchedulePreview {
  state: SchedulePreviewState;
  dateKey: string;
  time: string;
  kind: ScheduleKind;
  brandId: string | null;
  brandName: string | null;
  timeZone: string | null;
  instant: Date | null;
  displayTime: string | null;
  displayTimeZone: string;
  blockers: SchedulePreviewBlocker[];
  warnings: SchedulePreviewBlocker[];
  conflicts: SchedulerCalendarEvent[];
  capacity: {
    cap: number | null;
    postsToday: number | null;
    remaining: number | null;
    isToday: boolean;
    reference: 'CURRENT_DAY_ONLY' | 'UNKNOWN';
  };
  advisory: AdvisoryWindow[];
  advisoryOptimal: boolean;
  event: SchedulerCalendarEvent | null;
  command: ScheduleCommandGate;
  provenance: 'PREVIEW_ONLY';
}

export interface ScheduleCommandPayload {
  workspace_id: string;
  brand_id: string;
  state: 'publish';
  risk_level: 'low';
  scheduled_for: string;
  caption: '';
  topic: '';
}

export interface ScheduleDispatchResult {
  ok: boolean;
  message: string;
  scheduledPostId?: string;
  transactionId?: string;
  lifecycle?: string;
  verification?: string;
}

export function buildScheduleCommandPayload(
  preview: SchedulePreview,
  workspaceId: string,
): ScheduleCommandPayload | null {
  if (preview.state !== 'VALID' || preview.command.state !== 'ADVERTISED' || !preview.instant || !preview.brandId) return null;
  const scopedWorkspace = String(workspaceId || '').trim();
  if (!scopedWorkspace) return null;
  return {
    workspace_id: scopedWorkspace,
    brand_id: preview.brandId,
    state: 'publish',
    risk_level: 'low',
    scheduled_for: preview.instant.toISOString(),
    caption: '',
    topic: '',
  };
}

export interface SchedulePreviewInput {
  brand: CadenceBrand | null;
  dateKey: string;
  time: string;
  kind: ScheduleKind;
  displayTimeZone?: string;
  now?: Date;
}

export const SCHEDULE_COMMAND_CANDIDATES = [
  'posts.schedule',
  'content.schedule',
  'schedule.create',
  'schedule.post',
] as const;

export function evaluateScheduleCommandGate(
  commands: Array<{ id?: string }> | null | undefined,
): ScheduleCommandGate {
  const advertised = commands?.find((command) => command?.id && SCHEDULE_COMMAND_CANDIDATES.includes(command.id as typeof SCHEDULE_COMMAND_CANDIDATES[number]));
  if (advertised?.id) {
    return {
      state: 'ADVERTISED',
      reason: `A governed scheduling command is advertised: ${advertised.id}. The preview can request a durable scheduled post; publication remains a separate governed step.`,
      requiredContract: [],
      advertisedCommand: advertised.id,
    };
  }
  return {
    state: 'UNAVAILABLE',
    reason: 'No governed scheduling command is advertised by the gateway. This preview cannot be admitted or executed.',
    requiredContract: [
      'A workspace-scoped governed scheduling command, for example posts.schedule',
      'Role and scope authorization in the command registry',
      'Risk and policy evaluation before admission',
      'Idempotency key and an audit/evidence receipt',
      'No direct PUT /schedule mutation or UI-side scheduling bypass',
    ],
    advertisedCommand: null,
  };
}

function validDateKey(dateKey: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey);
  if (!match) return false;
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === dateKey;
}

function validTime(time: string): boolean {
  return /^([01]\d|2[0-3]):([0-5]\d)$/.test(time);
}

function displayTimeOf(instant: Date, timeZone: string): string {
  try {
    return new Intl.DateTimeFormat('en-GB', {
      timeZone,
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(instant);
  } catch {
    return instant.toISOString().slice(11, 16);
  }
}

export function buildSchedulePreview(
  input: SchedulePreviewInput,
  cadenceEvents: SchedulerCalendarEvent[] = [],
  advisoryWindows: AdvisoryWindow[] = [],
  commandGate: ScheduleCommandGate = evaluateScheduleCommandGate(null),
): SchedulePreview {
  const blockers: SchedulePreviewBlocker[] = [];
  const warnings: SchedulePreviewBlocker[] = [];
  const addBlocker = (code: string, message: string) => blockers.push({ code, message, severity: 'blocker' });
  const addWarning = (code: string, message: string) => warnings.push({ code, message, severity: 'warning' });

  const displayTimeZone = input.displayTimeZone && isValidTimeZone(input.displayTimeZone) ? input.displayTimeZone : 'UTC';
  const brand = input.brand;
  const dateValid = validDateKey(input.dateKey);
  const timeValid = validTime(input.time);

  if (!brand) addBlocker('BRAND_REQUIRED', 'Select an observed brand before previewing a schedule.');
  if (!dateValid) addBlocker('DATE_INVALID', 'Enter a valid calendar date in YYYY-MM-DD form.');
  if (!timeValid) addBlocker('TIME_INVALID', 'Enter a valid 24-hour time in HH:MM form.');

  const timeZone = brand?.timezone?.trim() || null;
  if (brand && (!timeZone || !isValidTimeZone(timeZone))) {
    addBlocker('TIMEZONE_UNKNOWN', 'The selected brand has no valid timezone. The preview cannot produce an instant.');
  }

  let instant: Date | null = null;
  if (brand && dateValid && timeValid && timeZone && isValidTimeZone(timeZone)) {
    const [year, month, day] = input.dateKey.split('-').map(Number);
    const [hour, minute] = input.time.split(':').map(Number);
    const converted = zonedTimeToUtc(year, month, day, hour, minute, timeZone);
    if (converted.invalid) {
      addBlocker('NONEXISTENT_LOCAL_TIME', `This local time does not exist in ${timeZone} (DST spring-forward gap).`);
    } else {
      instant = converted.date;
      if (converted.ambiguous) {
        addWarning('AMBIGUOUS_LOCAL_TIME', `This local time occurs twice in ${timeZone}; the earlier occurrence is previewed.`);
      }
      if (!instant) addBlocker('INVALID_INSTANT', 'The selected local time did not resolve to a valid instant.');
    }
  }

  const conflicts = brand && dateValid
    ? cadenceEvents.filter((event) => event.kind === 'cadence'
      && event.brandId === brand.brand_id
      && event.dateKey === input.dateKey
      && (event.brandLocalTime === input.time || event.displayTime === input.time))
    : [];
  for (const conflict of conflicts) {
    const sameKind = conflict.type === input.kind;
    addWarning(
      'EXISTING_CADENCE_SLOT',
      `The brand already declares a ${sameKind ? input.kind : conflict.type} cadence slot at ${conflict.brandLocalTime || conflict.displayTime || 'an unknown time'}.`,
    );
  }

  const cap = typeof brand?.max_posts_per_day === 'number' ? brand.max_posts_per_day : null;
  const postsToday = typeof brand?.posts_today === 'number' ? brand.posts_today : null;
  const remaining = cap !== null && postsToday !== null ? Math.max(0, cap - postsToday) : null;
  const isToday = Boolean(timeZone && input.dateKey === todayKeyInTimeZone(timeZone));
  if (isToday && remaining === 0) {
    addWarning('BRAND_CAP_REACHED', `The brand daily cap reference is already reached (${postsToday}/${cap}) for the current day.`);
  }

  const advisory = dateValid ? advisoryForDate(input.dateKey, advisoryWindows) : [];
  const advisoryOptimal = advisory.some((window) => window.isOptimal);

  const state: SchedulePreviewState = blockers.length ? 'INVALID' : instant ? 'VALID' : 'UNKNOWN';
  const displayTime = instant ? displayTimeOf(instant, displayTimeZone) : null;

  const event: SchedulerCalendarEvent | null = state === 'VALID' && instant && brand
    ? {
        id: `preview:${brand.brand_id}:${input.dateKey}:${input.time}:${input.kind}`,
        kind: 'preview',
        brandId: brand.brand_id,
        brandName: brand.brand_name ?? brand.brand_id,
        title: `Preview · ${input.kind === 'news' ? 'News' : 'Content'} slot`,
        type: input.kind,
        status: 'PREVIEW',
        provenance: 'PREVIEW_ONLY',
        instant,
        dateKey: input.dateKey,
        displayTime,
        brandLocalDate: input.dateKey,
        brandLocalTime: input.time,
        brandTimeZone: timeZone,
        warnings: [...blockers, ...warnings].map((item) => item.code),
      }
    : null;

  return {
    state,
    dateKey: input.dateKey,
    time: input.time,
    kind: input.kind,
    brandId: brand?.brand_id ?? null,
    brandName: brand?.brand_name ?? brand?.brand_id ?? null,
    timeZone,
    instant,
    displayTime,
    displayTimeZone,
    blockers,
    warnings,
    conflicts,
    capacity: {
      cap,
      postsToday,
      remaining,
      isToday,
      reference: cap !== null && postsToday !== null ? 'CURRENT_DAY_ONLY' : 'UNKNOWN',
    },
    advisory,
    advisoryOptimal,
    event,
    command: commandGate,
    provenance: 'PREVIEW_ONLY',
  };
}
