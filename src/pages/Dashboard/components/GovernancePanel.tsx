import { BrainCircuit, ShieldCheck, Zap } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '../../../lib/utils';

export interface GovernanceEvidence {
  rbacSummary: string;
  rbacDetail: string;
  aiSummary: string;
  aiDetail: string;
  gatingSummary: string;
  gatingDetail: string;
}

interface GovernancePanelProps {
  evidence: GovernanceEvidence | null;
}

export function GovernancePanel({ evidence }: GovernancePanelProps) {
  if (!evidence) {
    return (
      <div className="cc-panel cc-panel-command">
        <div className="text-[10px] font-medium tracking-[0.14em] text-slate-500 uppercase">
          Governance
        </div>
        <div className="mt-0.5 text-sm text-slate-200 font-medium">Policy enforcement</div>
        <div className="mt-4 text-xs text-slate-500 font-mono">
          awaiting policy state from backend
        </div>
      </div>
    );
  }

  return (
    <div className="cc-panel cc-panel-command">
      <div className="text-[10px] font-medium tracking-[0.14em] text-slate-500 uppercase">
        Governance
      </div>
      <div className="mt-0.5 text-sm text-slate-200 font-medium">Policy enforcement</div>

      <div className="mt-4 space-y-2">
        <Row
          icon={<ShieldCheck className="w-4 h-4 text-emerald-300" />}
          summary={evidence.rbacSummary}
          detail={evidence.rbacDetail}
        />
        <Row
          icon={<BrainCircuit className="w-4 h-4 text-cyan-300" />}
          summary={evidence.aiSummary}
          detail={evidence.aiDetail}
        />
        <Row
          icon={<Zap className="w-4 h-4 text-amber-300" />}
          summary={evidence.gatingSummary}
          detail={evidence.gatingDetail}
        />
      </div>
    </div>
  );
}

function Row({
  icon,
  summary,
  detail,
}: {
  icon: ReactNode;
  summary: string;
  detail: string;
}) {
  return (
    <div
      className={cn(
        'flex items-start gap-3 rounded-lg border border-white/[0.06] bg-white/[0.02] px-3 py-2.5',
      )}
    >
      <div className="mt-0.5 shrink-0">{icon}</div>
      <div className="min-w-0">
        <div className="text-xs text-slate-200 truncate">{summary}</div>
        <div className="text-[10px] text-slate-500 font-mono truncate">{detail}</div>
      </div>
    </div>
  );
}
