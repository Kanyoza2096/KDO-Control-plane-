import { BrainCircuit, ShieldCheck, Zap } from 'lucide-react';
import type { ReactNode } from 'react';
import type { GuardianSnapshot } from '../../../lib/commandGuardian';
import type { AutonomyLevel } from '../../../lib/autonomyPolicy';
import { cn } from '../../../lib/utils';

interface GovernancePanelProps {
  operatorRole: 'viewer' | 'operator' | 'owner' | 'admin';
  credentialStatus: 'active' | 'expired' | 'revoked' | 'disconnected' | 'unknown';
  credentialScopes: ReadonlyArray<string>;
  autonomyLevel: AutonomyLevel;
  guardian: GuardianSnapshot;
}

export function GovernancePanel({
  operatorRole,
  credentialStatus,
  credentialScopes,
  autonomyLevel,
  guardian,
}: GovernancePanelProps) {
  const rbacSummary =
    credentialStatus === 'active'
      ? `${operatorRole} · ${credentialScopes.length} scope${credentialScopes.length === 1 ? '' : 's'}`
      : `credentials ${credentialStatus}`;
  const rbacDetail =
    credentialStatus === 'active'
      ? credentialScopes.slice(0, 3).join(' · ') +
        (credentialScopes.length > 3 ? ` +${credentialScopes.length - 3}` : '')
      : 'no active session — actions will be refused';

  // Guardian snapshot fields depend on your commandGuardian.ts shape.
  // We read defensively with fallbacks so an evolving schema never breaks the panel.
  const g = guardian as unknown as {
    proposalsToday?: number;
    proposalsAccepted?: number;
    gatedActions?: number;
    gatedBypassed?: number;
    lastPolicyChange?: { at: string; actor: string } | null;
  };

  const aiSummary =
    typeof g.proposalsToday === 'number'
      ? `${g.proposalsAccepted ?? 0}/${g.proposalsToday} proposals accepted`
      : `autonomy ${autonomyLevel}`;
  const aiDetail =
    g.lastPolicyChange
      ? `last policy change ${g.lastPolicyChange.at} · @${g.lastPolicyChange.actor}`
      : `current level ${autonomyLevel} · AI proposes, policy decides`;

  const gatingSummary =
    typeof g.gatedActions === 'number'
      ? `${g.gatedActions} gated · ${g.gatedBypassed ?? 0} bypassed`
      : 'dangerous actions gated';
  const gatingDetail =
    typeof g.gatedActions === 'number'
      ? g.gatedBypassed
        ? `${g.gatedBypassed} bypassed — review required`
        : 'no bypass detected'
      : 'bypass counters not reported by backend';

  return (
    <div className="cc-panel cc-panel-command">
      <div className="text-[10px] font-medium tracking-[0.14em] text-slate-500 uppercase">
        Governance
      </div>
      <div className="mt-0.5 text-sm text-slate-200 font-medium">Policy enforcement</div>

      <div className="mt-4 space-y-2">
        <Row
          icon={<ShieldCheck className="w-4 h-4 text-emerald-300" />}
          summary={rbacSummary}
          detail={rbacDetail}
          tone={credentialStatus === 'active' ? 'healthy' : 'critical'}
        />
        <Row
          icon={<BrainCircuit className="w-4 h-4 text-cyan-300" />}
          summary={aiSummary}
          detail={aiDetail}
          tone="healthy"
        />
        <Row
          icon={<Zap className="w-4 h-4 text-amber-300" />}
          summary={gatingSummary}
          detail={gatingDetail}
          tone={(g.gatedBypassed ?? 0) > 0 ? 'critical' : 'healthy'}
        />
      </div>
    </div>
  );
}

function Row({
  icon,
  summary,
  detail,
  tone,
}: {
  icon: ReactNode;
  summary: string;
  detail: string;
  tone: 'healthy' | 'critical';
}) {
  return (
    <div
      className={cn(
        'flex items-start gap-3 rounded-lg border px-3 py-2.5',
        tone === 'critical'
          ? 'border-rose-500/30 bg-rose-500/[0.05]'
          : 'border-white/[0.06] bg-white/[0.02]',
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
