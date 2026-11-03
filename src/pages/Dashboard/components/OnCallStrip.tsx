import { cn } from '../../../lib/utils';

export interface OnCallPerson {
  id: string;
  name: string;
  initials: string;
  role: string;
  paged: boolean;
}

interface OnCallStripProps {
  people: ReadonlyArray<OnCallPerson>;
  openIncidents: number;
}

export function OnCallStrip({ people, openIncidents }: OnCallStripProps) {
  if (people.length === 0) {
    return (
      <div className="flex items-center gap-2 text-[11px] text-slate-500 font-mono">
        <span className="h-1.5 w-1.5 rounded-full bg-slate-500" aria-hidden="true" />
        no on-call rotation configured
      </div>
    );
  }

  return (
    <div
      className="flex items-center gap-3"
      role="status"
      aria-label={`${people.length} on-call responders. ${openIncidents} open incidents.`}
    >
      <div className="flex -space-x-2">
        {people.map((p) => (
          <div
            key={p.id}
            title={`${p.name} · ${p.role}${p.paged ? ' · paged' : ''}`}
            className={cn(
              'relative w-7 h-7 rounded-full border-2 flex items-center justify-center text-[10px] font-medium',
              p.paged
                ? 'bg-rose-500/25 border-rose-500/60 text-rose-100'
                : 'bg-slate-700/60 border-white/10 text-slate-200',
            )}
          >
            {p.initials}
            {p.paged && (
              <span
                className="absolute -bottom-0.5 -right-0.5 h-2 w-2 rounded-full bg-rose-400 ring-2 ring-[#0b0f14]"
                aria-hidden="true"
              />
            )}
          </div>
        ))}
      </div>
      <div className="text-[10px] font-mono text-slate-400 leading-tight">
        {openIncidents > 0 ? (
          <>
            <div className="text-rose-300">
              {openIncidents} paged responder{openIncidents === 1 ? '' : 's'}
            </div>
            <div className="text-slate-500">respond now</div>
          </>
        ) : (
          <>
            <div className="text-slate-400">on-call clear</div>
            <div className="text-slate-600">{people.length} available</div>
          </>
        )}
      </div>
    </div>
  );
}
