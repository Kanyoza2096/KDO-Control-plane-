import { AlertTriangle, CheckCircle2, CircleDashed, ShieldCheck } from 'lucide-react';
import { PAGE_REGISTRY } from '../../pages/registry';
import { getPageContractAlignment, getPageContractSummary, type PageContractStatus } from '../../lib/pageContractAlignment';
import { cn } from '../../lib/utils';

type Row = { id: string; label: string; status: PageContractStatus; notes: string };

const tone: Record<PageContractStatus, string> = {
  authoritative: 'text-emerald-300 border-emerald-500/20 bg-emerald-500/5',
  'backend-bound': 'text-cyan-300 border-cyan-500/20 bg-cyan-500/5',
  'legacy-mutation': 'text-amber-300 border-amber-500/20 bg-amber-500/5',
  'local-tool': 'text-slate-300 border-slate-500/25 bg-slate-500/5',
  unbound: 'text-slate-400 border-slate-700/50 bg-slate-900/30',
};

function Icon({ status }: { status: PageContractStatus }) {
  if (status === 'authoritative') return <ShieldCheck className="h-3.5 w-3.5" />;
  if (status === 'backend-bound') return <CheckCircle2 className="h-3.5 w-3.5" />;
  if (status === 'legacy-mutation') return <AlertTriangle className="h-3.5 w-3.5" />;
  return <CircleDashed className="h-3.5 w-3.5" />;
}

function label(status: PageContractStatus) {
  return status === 'legacy-mutation' ? 'LEGACY MUTATION' : status.replace('-', ' ').toUpperCase();
}

export function BackendContractCoverage() {
  const summary = getPageContractSummary();
  const rows: Row[] = PAGE_REGISTRY.map((page) => {
    const contract = getPageContractAlignment(page.id);
    return { id: page.id, label: page.label, status: contract.status, notes: contract.notes };
  });
  const attention = rows.filter((r) => r.status === 'legacy-mutation' || r.status === 'unbound');

  return (
    <section className="mc-panel mc-contract-coverage mx-4 mb-4 font-mono" aria-label="Backend contract coverage">
      <div className="mc-contract-head flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-[10px] uppercase tracking-[0.18em] text-slate-500">Command Center contract coverage</div>
          <div className="mt-1 text-sm font-semibold text-slate-100">UI-to-backend alignment is now explicit</div>
        </div>
        <div className="mc-contract-stats flex flex-wrap gap-2 text-[9px]">
          <span className={cn('rounded border px-2 py-1', tone.authoritative)}>AUTH {summary.authoritative}</span>
          <span className={cn('rounded border px-2 py-1', tone['backend-bound'])}>BOUND {summary['backend-bound']}</span>
          <span className={cn('rounded border px-2 py-1', tone['legacy-mutation'])}>LEGACY {summary['legacy-mutation']}</span>
          <span className={cn('rounded border px-2 py-1', tone['local-tool'])}>LOCAL {summary['local-tool']}</span>
          <span className={cn('rounded border px-2 py-1', tone.unbound)}>UNBOUND {summary.unbound}</span>
        </div>
      </div>
      {attention.length > 0 && (
        <div className="mt-4 grid gap-2 md:grid-cols-2 xl:grid-cols-3">
          {attention.map((row) => (
            <div key={row.id} className={cn('mc-contract-card rounded-lg border p-3', tone[row.status])} title={row.notes}>
              <div className="flex items-center gap-2 text-[10px] font-semibold">
                <Icon status={row.status} />
                <span>{row.label}</span>
              </div>
              <div className="mt-1 text-[9px] opacity-80">{label(row.status)}</div>
            </div>
          ))}
        </div>
      )}
      <div className="mc-contract-note mt-3 text-[9px] leading-relaxed text-slate-600">
        Conservative classification: backend-bound means the page reads through the centralized API client; it does not imply that every mutation is already governed by KCPG + Action Kernel. Unknown/unbound is not treated as healthy.
      </div>
    </section>
  );
}
