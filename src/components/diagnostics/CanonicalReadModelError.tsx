import { AlertTriangle, Copy, RefreshCw } from 'lucide-react';
import { ApiError } from '../../lib/apiClient';

type Props = {
  error: unknown;
  onRetry?: () => void;
  title?: string;
};

export function CanonicalReadModelError({ error, onRetry, title = 'Canonical read model unavailable' }: Props) {
  const isApi = error instanceof ApiError;
  const now = new Date().toISOString();
  const path = isApi ? error.path || 'unknown' : 'unknown';
  const method = isApi ? error.method : 'unknown';
  const status = isApi ? String(error.status) : 'unknown';
  const correlationId = isApi ? error.correlationId : 'unknown';
  const errorClass = isApi ? `HTTP_${error.status}` : error instanceof Error ? error.name : 'UNKNOWN_ERROR';

  const copy = async () => {
    try { await navigator.clipboard?.writeText(`${method} ${path}\nstatus=${status}\nclass=${errorClass}\ncorrelation_id=${correlationId}\ntimestamp=${now}`); } catch { /* diagnostics remain visible */ }
  };

  return (
    <section className="rounded-2xl border border-rose-300/20 bg-rose-300/[.04] p-4 text-rose-100" role="alert">
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" />
        <div className="min-w-0 flex-1">
          <div className="text-sm font-medium">{title}</div>
          <p className="mt-1 text-xs leading-5 text-rose-200/80">{error instanceof Error ? error.message : 'The authoritative backend read could not be completed.'}</p>
          <dl className="mt-3 grid grid-cols-1 gap-2 text-[10px] font-mono text-rose-200/65 sm:grid-cols-2">
            <div><dt className="uppercase text-rose-300/45">path</dt><dd className="break-all">{path}</dd></div>
            <div><dt className="uppercase text-rose-300/45">method / status</dt><dd>{method} / {status}</dd></div>
            <div><dt className="uppercase text-rose-300/45">error class</dt><dd>{errorClass}</dd></div>
            <div><dt className="uppercase text-rose-300/45">correlation ID</dt><dd className="break-all">{correlationId}</dd></div>
            <div><dt className="uppercase text-rose-300/45">timestamp</dt><dd>{now}</dd></div>
          </dl>
          <div className="mt-3 flex flex-wrap gap-2">
            {onRetry && <button type="button" onClick={onRetry} className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-white/[.05] px-3 py-2 text-[11px] text-slate-200"><RefreshCw className="h-3 w-3" /> Retry</button>}
            <button type="button" onClick={() => void copy()} className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-white/[.03] px-3 py-2 text-[11px] text-slate-300"><Copy className="h-3 w-3" /> Copy diagnostics</button>
          </div>
        </div>
      </div>
    </section>
  );
}
