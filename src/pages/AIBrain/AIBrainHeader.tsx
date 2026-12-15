import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { BrainCircuit, Clock3, Database, RefreshCw, ShieldCheck } from 'lucide-react';
import { ProvenanceLegend } from './AIBrainPrimitives';
import { formatTimestamp } from './brainProjection';

export function AIBrainHeader({
  workspaceId,
  sourcesBound,
  sourcesTotal,
  lastReadAt,
  isRefreshing,
  onRefresh,
  partial,
}: {
  workspaceId: string | null;
  sourcesBound: number;
  sourcesTotal: number;
  lastReadAt: string | null;
  isRefreshing: boolean;
  onRefresh: () => void;
  partial: boolean;
}) {
  const coverage = sourcesTotal > 0 ? Math.round((sourcesBound / sourcesTotal) * 100) : 0;
  const coverageVariant = sourcesBound === 0
    ? (isRefreshing ? 'cyan' : 'warning')
    : partial
      ? 'warning'
      : 'success';
  const coverageLabel = sourcesBound === 0
    ? (isRefreshing ? 'READING SOURCES' : 'NO SOURCES BOUND')
    : `${sourcesBound}/${sourcesTotal} SOURCES BOUND`;
  return (
    <header className="aib-hero relative overflow-hidden rounded-3xl border border-cyan-300/15">
      <div className="aib-hero-grid" aria-hidden="true" />
      <div className="relative flex flex-col gap-5 p-5 sm:p-6 xl:flex-row xl:items-end xl:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 font-mono text-[9px] font-bold uppercase tracking-[.22em] text-cyan-300">
            <span className="aib-brain-mark">
              <BrainCircuit className="h-4 w-4" aria-hidden="true" />
            </span>
            KDO / INTELLIGENCE / COGNITIVE OBSERVABILITY
          </div>
          <h1 className="mt-3 text-2xl font-semibold tracking-tight text-white sm:text-3xl">AI Brain</h1>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-400">
            A workspace-scoped, read-only projection of the mind events, AI profiles, routing configuration and
            capability telemetry the backend actually returns. Architecture is labelled; cognition is not simulated.
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Badge variant="cyan">BACKEND-REPORTED</Badge>
            <Badge variant="secondary">READ-ONLY PROJECTION</Badge>
            <Badge variant={coverageVariant}>{coverageLabel}</Badge>
            <Badge variant="purple" className="max-w-full break-all">
              WORKSPACE {workspaceId ?? 'UNBOUND'}
            </Badge>
          </div>
        </div>

        <div className="flex w-full flex-col gap-3 sm:flex-row sm:items-stretch xl:w-auto xl:flex-col xl:items-end">
          <div className="min-w-0 rounded-2xl border border-white/10 bg-black/25 p-3 sm:min-w-[15rem]">
            <div className="flex items-center justify-between gap-3">
              <span className="font-mono text-[9px] uppercase tracking-[.14em] text-slate-500">Source coverage</span>
              <span className="font-mono text-[10px] text-cyan-200">{coverage}%</span>
            </div>
            <div
              className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10"
              role="progressbar"
              aria-label="Backend source coverage"
              aria-valuemin={0}
              aria-valuemax={sourcesTotal}
              aria-valuenow={sourcesBound}
            >
              <div className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-violet-400" style={{ width: `${coverage}%` }} />
            </div>
            <div className="mt-1 font-mono text-[8px] uppercase tracking-[.12em] text-slate-600">CONTRACT BACKEND-BOUND</div>
            <div className="mt-2 flex items-center gap-1.5 font-mono text-[9px] text-slate-500">
              <Clock3 className="h-3 w-3" aria-hidden="true" />
              LAST COMPLETED READ {formatTimestamp(lastReadAt)}
            </div>
            <div className="mt-1 flex items-center gap-1.5 font-mono text-[9px] text-slate-600">
              <Database className="h-3 w-3" aria-hidden="true" />
              Polling is not proof of live cognition.
            </div>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onRefresh}
            loading={isRefreshing}
            leftIcon={<RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />}
            className="w-full sm:w-auto"
          >
            Refresh evidence
          </Button>
        </div>
      </div>

      <div className="relative flex flex-col gap-2 border-t border-white/[.06] px-5 py-3 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-2 font-mono text-[9px] uppercase tracking-[.1em] text-slate-500">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
          Evidence labels
        </div>
        <ProvenanceLegend className="lg:justify-end" />
      </div>
    </header>
  );
}
