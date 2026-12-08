import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Info, LockKeyhole, ShieldAlert, X } from 'lucide-react';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import {
  buildCadenceEvents,
  isValidTimeZone,
  todayKeyInTimeZone,
  type AdvisoryWindow,
  type CalendarLayerState,
  type SchedulerCalendarEvent,
} from '../../lib/schedulerCalendar';
import {
  buildSchedulePreview,
  evaluateScheduleCommandGate,
  type ScheduleKind,
} from '../../lib/scheduleComposer';
import type { BrandSchedulerStatus } from './BrandSchedulerCard';

function browserTimeZone(): string {
  try {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    return zone && isValidTimeZone(zone) ? zone : 'UTC';
  } catch {
    return 'UTC';
  }
}

function formatObserved(timestamp: number | null): string {
  return timestamp ? new Date(timestamp).toLocaleString() : 'NOT RECORDED';
}

function previewBadgeVariant(state: 'VALID' | 'INVALID' | 'UNKNOWN'): 'cyan' | 'warning' | 'outline' {
  if (state === 'VALID') return 'cyan';
  if (state === 'INVALID') return 'warning';
  return 'outline';
}

export interface ScheduleComposerProps {
  brands: BrandSchedulerStatus[];
  scheduleState: CalendarLayerState;
  scheduleObservedAt: number | null;
  scheduleError?: string | null;
  optimalWindows: AdvisoryWindow[];
  optimalState: CalendarLayerState;
  optimalObservedAt: number | null;
  optimalError?: string | null;
  onPreviewChange: (event: SchedulerCalendarEvent | null) => void;
  onClose: () => void;
  displayTimeZone?: string;
  advertisedCommands?: Array<{ id?: string }>;
}

export function ScheduleComposer({
  brands,
  scheduleState,
  scheduleObservedAt,
  scheduleError,
  optimalWindows,
  optimalState,
  optimalObservedAt,
  optimalError,
  onPreviewChange,
  onClose,
  displayTimeZone = browserTimeZone(),
  advertisedCommands = [],
}: ScheduleComposerProps) {
  const [brandId, setBrandId] = useState(brands[0]?.brand_id ?? '');
  const [dateKey, setDateKey] = useState(() => {
    const zone = brands[0]?.timezone && isValidTimeZone(brands[0].timezone) ? brands[0].timezone : displayTimeZone;
    return todayKeyInTimeZone(zone);
  });
  const [time, setTime] = useState('09:00');
  const [kind, setKind] = useState<ScheduleKind>('content');

  useEffect(() => {
    if (!brandId && brands[0]) setBrandId(brands[0].brand_id);
  }, [brandId, brands]);

  const brand = brands.find((item) => item.brand_id === brandId) ?? null;
  const brandZone = brand?.timezone && isValidTimeZone(brand.timezone) ? brand.timezone : displayTimeZone;
  const cadenceEvents = useMemo(
    () => buildCadenceEvents(brands, [dateKey], displayTimeZone),
    [brands, dateKey, displayTimeZone],
  );
  const commandGate = useMemo(() => evaluateScheduleCommandGate(advertisedCommands), [advertisedCommands]);
  const preview = useMemo(
    () => buildSchedulePreview({ brand, dateKey, time, kind, displayTimeZone }, cadenceEvents, optimalWindows, commandGate),
    [brand, dateKey, time, kind, displayTimeZone, cadenceEvents, optimalWindows, commandGate],
  );

  useEffect(() => {
    onPreviewChange(preview.event);
  }, [preview.event, onPreviewChange]);

  useEffect(() => () => onPreviewChange(null), [onPreviewChange]);

  const scheduleIncomplete = scheduleState !== 'OBSERVED' && scheduleState !== 'STALE';
  const previewStepClass = preview.state === 'VALID' ? 'is-active' : preview.state === 'INVALID' ? 'is-warning' : '';

  return (
    <section className="kdo-composer" aria-labelledby="kdo-schedule-composer-title">
      <div className="kdo-composer-head">
        <div className="min-w-0">
          <div className="kdo-composer-kicker">Scheduler · governed lifecycle</div>
          <h3 id="kdo-schedule-composer-title" className="kdo-composer-title">Preview a schedule slot</h3>
          <p className="kdo-composer-sub">
            Choose a brand, date and time. This preview validates the slot against the observed cadence and timezone rules.
            It does not create, admit or execute a schedule.
          </p>
        </div>
        <button type="button" className="kdo-composer-close" onClick={onClose} aria-label="Close schedule preview">
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="kdo-composer-steps" aria-label="Governed schedule lifecycle">
        <div className="kdo-composer-step is-active"><b>1 · UNDERSTAND</b><span>Observed brand and cadence</span></div>
        <div className={`kdo-composer-step ${previewStepClass}`}><b>2 · PREVIEW</b><span>{preview.state === 'VALID' ? 'Valid slot preview' : preview.state === 'INVALID' ? 'Blocked preview' : 'Awaiting inputs'}</span></div>
        <div className="kdo-composer-step is-locked"><b>3 · ADMIT</b><span>No governed command</span></div>
        <div className="kdo-composer-step is-locked"><b>4 · EXECUTE</b><span>Locked</span></div>
        <div className="kdo-composer-step is-locked"><b>5 · VERIFY</b><span>Locked</span></div>
      </div>

      <div className="kdo-composer-body">
        {scheduleIncomplete && (
          <div className="kdo-composer-banner" role="status">
            <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              Cadence evidence is {scheduleState}. Conflict and capacity checks are incomplete.
              {scheduleError ? ` ${scheduleError}` : ''}
            </span>
          </div>
        )}
        {scheduleState === 'STALE' && (
          <div className="kdo-composer-banner" role="status">
            <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Last successful cadence snapshot shown; conflict and capacity checks may be out of date.</span>
          </div>
        )}

        <div className="kdo-composer-grid">
          <div className="kdo-composer-field">
            <label htmlFor="kdo-composer-brand">Brand</label>
            <select
              id="kdo-composer-brand"
              value={brandId}
              onChange={(event) => setBrandId(event.target.value)}
              disabled={!brands.length}
            >
              {brands.length ? brands.map((item) => (
                <option key={item.brand_id} value={item.brand_id}>{item.brand_name || item.brand_id}</option>
              )) : <option value="">No observed brand</option>}
            </select>
            <small>{brand ? `Observed from GET /schedule · ${brand.timezone || 'timezone unknown'}` : 'Select an observed brand.'}</small>
          </div>

          <div className="kdo-composer-field">
            <label htmlFor="kdo-composer-kind">Slot type</label>
            <select id="kdo-composer-kind" value={kind} onChange={(event) => setKind(event.target.value as ScheduleKind)}>
              <option value="content">Content</option>
              <option value="news">News</option>
            </select>
            <small>Cadence slots are declared as content or news.</small>
          </div>

          <div className="kdo-composer-field">
            <label htmlFor="kdo-composer-date">Date</label>
            <input id="kdo-composer-date" type="date" value={dateKey} onChange={(event) => setDateKey(event.target.value)} />
            <small>Brand-local date · {brandZone}</small>
          </div>

          <div className="kdo-composer-field">
            <label htmlFor="kdo-composer-time">Local time</label>
            <input id="kdo-composer-time" type="time" value={time} onChange={(event) => setTime(event.target.value)} />
            <small>24-hour local time in {brandZone}. DST gaps are rejected; repeated times are marked.</small>
          </div>
        </div>

        <div className="kdo-composer-summary" aria-live="polite">
          <div className="kdo-composer-summary-head">
            <div className="kdo-composer-summary-title">Preview result · read-only</div>
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge variant="outline" size="sm">PREVIEW · NOT SCHEDULED</Badge>
              <Badge variant={previewBadgeVariant(preview.state)} size="sm">{preview.state}</Badge>
            </div>
          </div>
          <div className="kdo-composer-summary-grid">
            <div className="kdo-composer-summary-row"><span>Brand local</span><b>{preview.dateKey} {preview.time} · {preview.timeZone || 'TIMEZONE UNKNOWN'}</b></div>
            <div className="kdo-composer-summary-row"><span>UTC instant</span><b>{preview.instant ? `${preview.instant.toISOString()} UTC` : 'UNRESOLVED'}</b></div>
            <div className="kdo-composer-summary-row"><span>Display time</span><b>{preview.displayTime ? `${preview.displayTime} ${preview.displayTimeZone}` : 'UNRESOLVED'}</b></div>
            <div className="kdo-composer-summary-row"><span>Capacity reference</span><b>{preview.capacity.reference === 'CURRENT_DAY_ONLY' && preview.capacity.remaining !== null ? `${preview.capacity.postsToday}/${preview.capacity.cap} today · ${preview.capacity.remaining} remaining` : 'UNKNOWN'}</b></div>
            <div className="kdo-composer-summary-row"><span>Advisory</span><b>{optimalState === 'OBSERVED' ? (preview.advisoryOptimal ? 'OPTIMAL PREDICTION OBSERVED' : 'NO OPTIMAL PREDICTION') : `ADVISORY ${optimalState}`}</b></div>
            <div className="kdo-composer-summary-row"><span>Evidence</span><b>GET /schedule {formatObserved(scheduleObservedAt)} · optimal {formatObserved(optimalObservedAt)}</b></div>
          </div>

          {preview.blockers.length > 0 && (
            <ul className="kdo-composer-list" aria-label="Preview blockers">
              {preview.blockers.map((item) => (
                <li key={item.code} className="is-blocker"><AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" /><span>{item.message} <code>{item.code}</code></span></li>
              ))}
            </ul>
          )}
          {preview.warnings.length > 0 && (
            <ul className="kdo-composer-list" aria-label="Preview warnings">
              {preview.warnings.map((item) => (
                <li key={`${item.code}:${item.message}`}><Info className="h-3.5 w-3.5" aria-hidden="true" /><span>{item.message} <code>{item.code}</code></span></li>
              ))}
            </ul>
          )}
          {optimalState === 'UNAVAILABLE' && optimalError && (
            <p className="mt-2 text-[9px] leading-4 text-slate-500">Advisory unavailable: {optimalError}</p>
          )}
        </div>

        <div className="kdo-composer-gate">
          <div className="kdo-composer-gate-head"><ShieldAlert className="h-4 w-4" aria-hidden="true" /> Scheduling contract unavailable</div>
          <p>{preview.command.reason}</p>
          {preview.command.requiredContract.length > 0 && (
            <ul>
              {preview.command.requiredContract.map((item) => <li key={item}>{item}</li>)}
            </ul>
          )}
        </div>

        <div className="kdo-composer-foot">
          <p>Preview only. No schedule is created, changed, admitted or executed. No direct PUT /schedule mutation is used.</p>
          <div className="kdo-composer-actions">
            <Button type="button" variant="secondary" size="sm" onClick={onClose}>Close</Button>
            <Button
              type="button"
              variant="cyber"
              size="sm"
              disabled
              leftIcon={<LockKeyhole className="h-3.5 w-3.5" />}
              title="No governed scheduling command is advertised by the gateway"
            >
              Request scheduling
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
