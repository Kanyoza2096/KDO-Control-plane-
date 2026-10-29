import { PageContainer } from '../../components/layout/PageContainer';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { AwaitingTelemetry } from '../../components/ui/AwaitingTelemetry';
import { CalendarClock, Plus, ShieldAlert, RefreshCw } from 'lucide-react';
import { useBackendQuery } from '../../hooks/useBackendQuery';
import { BrandSchedulerCard, type BrandSchedulerStatus } from '../../components/scheduler/BrandSchedulerCard';
import { api } from '../../lib/apiClient';

export function SchedulerPage() {
  const query = useBackendQuery(['schedule', 'live'], () => api.getSchedule());
  const data = query.data as any;
  const brands: BrandSchedulerStatus[] = Array.isArray(data?.schedule) ? data.schedule : [];

  const currentHourUtc = new Date().getUTCHours();

  const firedHoursToday: number[] = [];
  // (Optional: if the backend ever exposes per-brand fired hour marks,
  // feed them here so the timeline can highlight fires. Until then,
  // the timeline shows the declared schedule only.)
  void firedHoursToday;

  const totalPosts = brands.reduce((n, b) => n + (b.posts_today ?? 0), 0);
  const totalDeadLetters = brands.reduce((n, b) => n + (b.dead_letter_count ?? 0), 0);
  const runningCount = brands.filter((b) => b.running).length;

  return (
    <PageContainer>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 font-mono text-xl font-bold text-slate-100">
            <CalendarClock className="h-5 w-5 text-cyan-400" />
            SCHEDULER &amp; RECURRING WORK
          </h1>
          <p className="mt-1 text-xs text-slate-400">
            Schedules, execution windows and worker state as reported by the backend.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="warning">MUTATION CONTRACT UNAVAILABLE</Badge>
          <Button disabled variant="secondary" icon={<Plus className="h-4 w-4" />}>
            Create schedule
          </Button>
        </div>
      </div>

      {/* ── Live status grid ─────────────────────────────────────────── */}
      {query.isError ? (
        <div className="mt-4">
          <AwaitingTelemetry error={query.error?.message || 'Scheduler endpoint unreachable'} />
        </div>
      ) : query.isLoading ? (
        <div className="mt-4">
          <AwaitingTelemetry label="Loading scheduler state…" />
        </div>
      ) : !brands.length ? (
        <div className="mt-4">
          <AwaitingTelemetry
            label="No brands have an active scheduler"
            detail="The backend returned no per-brand scheduler records."
          />
        </div>
      ) : (
        <>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <SummaryTile
              label="Brands running"
              value={`${runningCount} / ${brands.length}`}
              accent={runningCount === brands.length ? 'emerald' : 'amber'}
            />
            <SummaryTile
              label="Posts today"
              value={String(totalPosts)}
              accent="cyan"
            />
            <SummaryTile
              label="Dead letters"
              value={String(totalDeadLetters)}
              accent={totalDeadLetters > 0 ? 'amber' : 'slate'}
            />
            <SummaryTile
              label="Current hour (UTC)"
              value={`${String(currentHourUtc).padStart(2, '0')}:00`}
              accent="violet"
            />
          </div>

          {/* ── Per-brand cards ─────────────────────────────────────── */}
          <div className="mt-4 space-y-4">
            {brands.map((b) => (
              <BrandSchedulerCard
                key={b.brand_id}
                sched={b}
                currentHourUtc={currentHourUtc}
                firedHoursToday={firedHoursToday}
              />
            ))}
          </div>

          <div className="mt-3 flex items-center justify-between text-[10px] text-slate-600">
            <span>
              {brands.length} brand{brands.length === 1 ? '' : 's'} · backend read-only projection
            </span>
            <button
              type="button"
              onClick={() => query.refetch()}
              className="flex items-center gap-1 text-slate-500 hover:text-slate-300"
            >
              <RefreshCw className="h-3 w-3" /> Refresh
            </button>
          </div>
        </>
      )}

      {/* ── Command boundary card (unchanged) ─────────────────────────── */}
      <Card variant="glass" className="mt-6 p-4">
        <div className="flex items-start gap-3">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
          <div>
            <h2 className="text-sm font-semibold text-slate-200">Scheduling command boundary</h2>
            <p className="mt-1 text-xs leading-5 text-slate-500">
              Create, pause and resume controls remain disabled until a real backend command
              contract, authorization rule and result-verification path are exposed.
            </p>
          </div>
        </div>
      </Card>
    </PageContainer>
  );
}

function SummaryTile({
  label,
  value,
  accent,
}: {
  label: string;
  value: string;
  accent: 'emerald' | 'cyan' | 'violet' | 'amber' | 'slate';
}) {
  const color = {
    emerald: 'text-emerald-300 border-emerald-500/20 bg-emerald-500/[0.04]',
    cyan: 'text-cyan-300 border-cyan-500/20 bg-cyan-500/[0.04]',
    violet: 'text-violet-300 border-violet-500/20 bg-violet-500/[0.04]',
    amber: 'text-amber-300 border-amber-500/20 bg-amber-500/[0.04]',
    slate: 'text-slate-300 border-slate-800 bg-slate-950/40',
  }[accent];

  return (
    <div className={`rounded-xl border p-3 ${color}`}>
      <div className="text-[10px] uppercase tracking-wider text-slate-500">{label}</div>
      <div className="mt-1 font-mono text-lg font-semibold">{value}</div>
    </div>
  );
}

export default SchedulerPage;
