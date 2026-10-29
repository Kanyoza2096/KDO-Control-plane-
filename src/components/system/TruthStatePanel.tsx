import { useMemo } from 'react';
import { ShieldCheck, ShieldQuestion } from 'lucide-react';
import { TruthStateBadge } from './TruthStateBadge';
import { useFrontendTruthStore } from '../../store/useFrontendTruthStore';
import { isAuthoritative } from '../../lib/frontendTruth';

export function TruthStatePanel() {
  const surfaces = useFrontendTruthStore((state) => state.surfaces);

  const rows = useMemo(
    () => Object.entries(surfaces).sort(([, a], [, b]) => b.updatedAt - a.updatedAt),
    [surfaces],
  );

  const verified = rows.filter(([, snapshot]) => isAuthoritative(snapshot.state)).length;

  return (
    <section className="rounded-2xl border border-white/10 bg-[#080c14]">
      <header className="flex items-center justify-between border-b border-white/10 p-4">
        <div>
          <div className="flex items-center gap-2 font-mono text-[9px] font-bold tracking-[0.18em] text-cyan-300">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            FRONTEND TRUTH FABRIC
          </div>
          <h2 className="mt-1 text-base font-semibold text-white">State authority matrix</h2>
          <p className="mt-1 text-xs text-slate-500">
            Verified means authoritative confirmation; all other states remain explicitly non-authoritative.
          </p>
        </div>
        <div className="hidden text-right sm:block">
          <div className="font-mono text-sm text-slate-200">{verified}/{rows.length}</div>
          <div className="font-mono text-[8px] text-slate-700">VERIFIED</div>
        </div>
      </header>

      {rows.length === 0 ? (
        <div className="flex items-center justify-center gap-2 p-8 font-mono text-[9px] tracking-[0.12em] text-slate-600">
          <ShieldQuestion className="h-4 w-4" aria-hidden="true" />
          NO REGISTERED FRONTEND SURFACES
        </div>
      ) : (
        <div className="divide-y divide-white/5">
          {rows.map(([surface, snapshot]) => (
            <div key={surface} className="flex items-center gap-3 px-4 py-3">
              <div className="min-w-0 flex-1">
                <div className="truncate text-xs font-semibold text-slate-300">{surface}</div>
                <div className="mt-1 font-mono text-[8px] text-slate-700">
                  SOURCE {snapshot.source}
                  {snapshot.correlationId ? ` · CORR ${snapshot.correlationId}` : ''}
                </div>
              </div>
              <TruthStateBadge surface={surface} />
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
