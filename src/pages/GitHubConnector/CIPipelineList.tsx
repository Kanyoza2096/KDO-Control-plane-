import { ExternalLink, GitBranch, CheckCircle2, XCircle, Clock, AlertCircle, Loader2 } from 'lucide-react';
import { useBackendQuery } from '../../hooks/useBackendQuery';
import { api } from '../../lib/apiClient';

interface CIRun {
  repo: string;
  id: number;
  name: string;
  status: string;
  conclusion: string | null;
  branch: string | null;
  event: string;
  run_number?: number;
  created_at: string;
  updated_at: string;
  html_url: string;
  workflow_id?: number;
}

function timeAgo(iso: string | null | undefined): string {
  if (!iso) return '—';
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return '—';
  const diff = Date.now() - then;
  const seconds = Math.floor(diff / 1000);
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  const months = Math.floor(days / 30);
  return `${months}mo ago`;
}

function statusBadge(status: string, conclusion: string | null) {
  if (status === 'completed') {
    if (conclusion === 'success') {
      return (
        <span className="flex items-center gap-1 rounded-full border border-emerald-400/20 bg-emerald-400/[0.06] px-2 py-0.5 text-[9px] uppercase tracking-wide text-emerald-300">
          <CheckCircle2 className="h-2.5 w-2.5" /> Success
        </span>
      );
    }
    if (conclusion === 'failure' || conclusion === 'timed_out') {
      return (
        <span className="flex items-center gap-1 rounded-full border border-rose-400/20 bg-rose-400/[0.06] px-2 py-0.5 text-[9px] uppercase tracking-wide text-rose-300">
          <XCircle className="h-2.5 w-2.5" /> {conclusion === 'timed_out' ? 'Timeout' : 'Failure'}
        </span>
      );
    }
    if (conclusion === 'cancelled') {
      return (
        <span className="flex items-center gap-1 rounded-full border border-slate-400/20 bg-slate-400/[0.06] px-2 py-0.5 text-[9px] uppercase tracking-wide text-slate-400">
          Cancelled
        </span>
      );
    }
    if (conclusion === 'skipped') {
      return (
        <span className="flex items-center gap-1 rounded-full border border-slate-400/20 bg-slate-400/[0.06] px-2 py-0.5 text-[9px] uppercase tracking-wide text-slate-400">
          Skipped
        </span>
      );
    }
    return (
      <span className="rounded-full border border-white/10 px-2 py-0.5 text-[9px] uppercase tracking-wide text-slate-400">
        {conclusion ?? 'completed'}
      </span>
    );
  }
  if (status === 'in_progress') {
    return (
      <span className="flex items-center gap-1 rounded-full border border-cyan-400/20 bg-cyan-400/[0.06] px-2 py-0.5 text-[9px] uppercase tracking-wide text-cyan-300">
        <Loader2 className="h-2.5 w-2.5 animate-spin" /> Running
      </span>
    );
  }
  if (status === 'queued' || status === 'waiting' || status === 'pending') {
    return (
      <span className="flex items-center gap-1 rounded-full border border-amber-400/20 bg-amber-400/[0.06] px-2 py-0.5 text-[9px] uppercase tracking-wide text-amber-300">
        <Clock className="h-2.5 w-2.5" /> {status}
      </span>
    );
  }
  return (
    <span className="rounded-full border border-white/10 px-2 py-0.5 text-[9px] uppercase tracking-wide text-slate-400">
      {status}
    </span>
  );
}

export function CIPipelineList() {
  const query = useBackendQuery<{
    ok: boolean;
    runs: CIRun[];
    count?: number;
    source: string;
    message?: string;
    error?: string;
    repos_scanned?: number;
    errors?: string[] | null;
  }>(['github', 'ci', 'live'], () => api.getGitHubCI(), { refetchInterval: 30_000 });

  const runs = query.data?.runs ?? [];
  const message = query.data?.message;
  const error = query.data?.error;
  const source = query.data?.source;
  const reposScanned = query.data?.repos_scanned;
  const partialErrors = query.data?.errors;

  const summary = {
    running: runs.filter((r) => r.status === 'in_progress').length,
    queued: runs.filter((r) => ['queued', 'waiting', 'pending'].includes(r.status)).length,
    success: runs.filter((r) => r.conclusion === 'success').length,
    failure: runs.filter((r) => ['failure', 'timed_out'].includes(r.conclusion ?? '')).length,
  };

  return (
    <div>
      <header className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between mb-3">
        <div>
          <div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-[.18em] text-cyan-300">
            <GitBranch className="h-4 w-4" /> GITHUB ACTIONS · CI PIPELINE
          </div>
          <div className="mt-1 flex items-center gap-3 text-[10px] text-slate-500">
            {summary.running > 0 && (
              <span className="flex items-center gap-1 text-cyan-300">
                <Loader2 className="h-2.5 w-2.5 animate-spin" /> {summary.running} running
              </span>
            )}
            {summary.queued > 0 && (
              <span className="text-amber-300">{summary.queued} queued</span>
            )}
            {summary.success > 0 && (
              <span className="text-emerald-300">{summary.success} success</span>
            )}
            {summary.failure > 0 && (
              <span className="text-rose-300">{summary.failure} failure</span>
            )}
          </div>
        </div>
        <div className="text-[10px] font-mono uppercase tracking-[.12em] text-slate-500">
          {runs.length} {runs.length === 1 ? 'run' : 'runs'} · source: <span className="text-slate-300">{source ?? 'unknown'}</span>
          {reposScanned !== undefined && ` · ${reposScanned} repos`}
        </div>
      </header>

      {query.isLoading && (
        <div className="flex items-center gap-2 text-sm text-slate-500">
          <Loader2 className="h-3.5 w-3.5 animate-spin" /> Loading CI status…
        </div>
      )}

      {query.isError && (
        <div className="rounded-lg border border-rose-500/20 bg-rose-500/[0.06] p-3 text-sm text-rose-300">
          {query.error?.message || 'Failed to load CI runs'}
        </div>
      )}

      {!query.isLoading && !query.isError && runs.length === 0 && (
        <div className="rounded-lg border border-amber-500/20 bg-amber-500/[0.04] p-3 text-sm text-amber-200">
          <div className="font-medium">{message || 'No CI workflow runs observed.'}</div>
          {!message && (
            <div className="mt-1 text-xs text-amber-300/80">
              Either no workflow has run recently, or the scanned repos have GitHub Actions disabled.
            </div>
          )}
        </div>
      )}

      {partialErrors && partialErrors.length > 0 && (
        <details className="mt-3 rounded-lg border border-amber-500/15 bg-amber-500/[0.03] p-2 text-[10px] text-amber-300/80">
          <summary className="cursor-pointer">
            {partialErrors.length} repo{partialErrors.length === 1 ? '' : 's'} failed to fetch CI status
          </summary>
          <ul className="mt-1 space-y-0.5 pl-4 list-disc">
            {partialErrors.map((e, i) => <li key={i}>{e}</li>)}
          </ul>
        </details>
      )}

      {runs.length > 0 && (
        <div className="mt-2 space-y-1.5">
          {runs.map((run) => (
            <a
              key={`${run.repo}-${run.id}`}
              href={run.html_url}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex items-center justify-between gap-3 rounded-lg border border-white/[0.06] bg-black/15 px-3 py-2 transition hover:border-cyan-400/20 hover:bg-cyan-400/[0.02]"
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="truncate text-xs font-medium text-slate-200">{run.name}</span>
                  <ExternalLink className="h-3 w-3 shrink-0 text-slate-600 opacity-0 transition group-hover:opacity-100" />
                  {run.run_number && (
                    <span className="shrink-0 text-[10px] text-slate-600">#{run.run_number}</span>
                  )}
                </div>
                <div className="mt-0.5 flex items-center gap-2 text-[10px] text-slate-500">
                  <span className="font-mono">{run.repo}</span>
                  {run.branch && <span className="truncate">· {run.branch}</span>}
                  {run.event && <span>· {run.event}</span>}
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {statusBadge(run.status, run.conclusion)}
                <span className="text-[10px] text-slate-500">{timeAgo(run.updated_at)}</span>
              </div>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
