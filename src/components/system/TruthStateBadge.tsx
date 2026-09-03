import { useEffect } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  CircleDashed,
  Clock3,
  Loader2,
  ShieldCheck,
  ShieldQuestion,
  XCircle,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import {
  useFrontendTruthStore,
} from '../../store/useFrontendTruthStore';
import type { TruthState } from '../../lib/frontendTruth';

const meta: Record<TruthState, { label: string; Icon: typeof CheckCircle2 }> = {
  loading: { label: 'LOADING', Icon: Loader2 },
  observed: { label: 'OBSERVED', Icon: CircleDashed },
  pending: { label: 'PENDING', Icon: Clock3 },
  acknowledged: { label: 'ACKNOWLEDGED', Icon: CheckCircle2 },
  verified: { label: 'VERIFIED', Icon: ShieldCheck },
  stale: { label: 'STALE', Icon: AlertTriangle },
  failed: { label: 'FAILED', Icon: XCircle },
  uncertain: { label: 'UNCERTAIN', Icon: ShieldQuestion },
};

export function TruthStateBadge({ surface }: { surface: string }) {
  const snapshot = useFrontendTruthStore((state) => state.surfaces[surface]);

  useEffect(() => {
    if (!snapshot) {
      useFrontendTruthStore.getState().dispatch(surface, {
        type: 'LOAD_STARTED',
        source: surface,
      });
    }
  }, [snapshot, surface]);

  const current = snapshot ?? useFrontendTruthStore.getState().get(surface);
  const { label, Icon } = meta[current.state];

  return (
    <span
      title={current.reason ?? `${surface}: ${label}`}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2 py-1 font-mono text-[8px] font-bold tracking-[0.1em]',
        current.state === 'verified' && 'border-emerald-400/20 bg-emerald-400/[0.05] text-emerald-300',
        current.state === 'observed' && 'border-cyan-400/20 bg-cyan-400/[0.05] text-cyan-300',
        current.state === 'pending' && 'border-amber-400/20 bg-amber-400/[0.05] text-amber-300',
        current.state === 'acknowledged' && 'border-sky-400/20 bg-sky-400/[0.05] text-sky-300',
        current.state === 'loading' && 'border-white/10 bg-white/[0.02] text-slate-500',
        current.state === 'stale' && 'border-amber-400/20 bg-amber-400/[0.05] text-amber-300',
        current.state === 'failed' && 'border-rose-400/20 bg-rose-400/[0.05] text-rose-300',
        current.state === 'uncertain' && 'border-violet-400/20 bg-violet-400/[0.05] text-violet-300',
      )}
    >
      <Icon className={cn('h-3 w-3', current.state === 'loading' && 'animate-spin')} aria-hidden="true" />
      {label}
    </span>
  );
}
