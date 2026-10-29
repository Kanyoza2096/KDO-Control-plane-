import { useMemo } from 'react';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { AwaitingTelemetry } from '../../components/ui/AwaitingTelemetry';
import { useStore } from '../../store/useStore';
import { GitBranch, CheckCircle2, XCircle, Circle } from 'lucide-react';

/**
 * Active proposal pipeline — stages derived from real proposal status.
 * No synthetic Monte Carlo / enclave theater.
 */
export function DecisionPipeline() {
  const activeProposal = useStore((s) => s.activeProposal);
  const authorizeProposal = useStore((s) => s.authorizeProposal);
  const quarantineProposal = useStore((s) => s.quarantineProposal);
  const showToast = useStore((s) => s.showToast);

  const stages = useMemo(() => {
    if (!activeProposal) return [];
    const st = activeProposal.status;
    const deliberating = st === 'deliberating';
    const approved = st === 'approved';
    const rejected = st === 'rejected';
    const quarantined = st === 'quarantined';

    return [
      {
        name: 'Proposal registered',
        status: 'completed' as const,
        desc: activeProposal.protocol || 'protocol —',
      },
      {
        name: 'Council deliberation',
        status: deliberating
          ? ('in_progress' as const)
          : approved || rejected || quarantined
            ? ('completed' as const)
            : ('pending' as const),
        desc: `${activeProposal.totalVotes ?? '—'} votes · ${activeProposal.approvalPercentage ?? '—'}% approval`,
      },
      {
        name: 'Authorization gate',
        status: approved
          ? ('completed' as const)
          : deliberating
            ? ('pending' as const)
            : rejected || quarantined
              ? ('completed' as const)
              : ('pending' as const),
        desc: approved
          ? 'Authorized'
          : quarantined
            ? 'Quarantined'
            : rejected
              ? 'Rejected'
              : 'Awaiting quorum / owner',
      },
      {
        name: 'Outcome',
        status:
          approved || rejected || quarantined
            ? ('completed' as const)
            : ('pending' as const),
        desc: st,
      },
    ];
  }, [activeProposal]);

  const handleAuthorize = async () => {
    try {
      await authorizeProposal();
    } catch (err: any) {
      showToast(`Authorize FAILED: ${err?.message || 'error'}`);
    }
  };

  const handleQuarantine = async () => {
    try {
      await quarantineProposal();
    } catch (err: any) {
      showToast(`Quarantine FAILED: ${err?.message || 'error'}`);
    }
  };

  if (!activeProposal) {
    return (
      <Card className="h-full" glow="none">
        <div className="flex items-center gap-2 mb-3">
          <GitBranch className="w-4 h-4 text-purple-400" />
          <h2 className="text-sm font-bold font-mono text-white tracking-wide uppercase">
            Active decision pipeline
          </h2>
        </div>
        <AwaitingTelemetry
          label="No active proposal"
          detail="Council store empty — load from backend history/members"
          className="border-0 bg-transparent py-12"
        />
      </Card>
    );
  }

  return (
    <Card
      className="h-full justify-between"
      glow={activeProposal.status === 'approved' ? 'emerald' : 'purple'}
    >
      <div>
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <GitBranch className="w-4 h-4 text-purple-400" />
            <h2 className="text-sm font-bold font-mono text-white tracking-wide uppercase">
              Active decision pipeline
            </h2>
          </div>
          <Badge
            variant={
              activeProposal.status === 'approved'
                ? 'success'
                : activeProposal.status === 'rejected' || activeProposal.status === 'quarantined'
                  ? 'error'
                  : 'purple'
            }
            size="md"
          >
            {activeProposal.id}
          </Badge>
        </div>

        <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 mb-4">
          <h3 className="text-sm font-bold text-slate-100 font-mono mb-1">
            {activeProposal.title}
          </h3>
          <div className="flex flex-wrap items-center gap-3 text-xs font-mono text-slate-400 mt-2">
            <span>
              BY:{' '}
              <strong className="text-sky-400">{activeProposal.proposedBy || '—'}</strong>
            </span>
            <span>
              PROTOCOL:{' '}
              <strong className="text-purple-400">{activeProposal.protocol || '—'}</strong>
            </span>
            <span>
              RISK:{' '}
              <strong className="text-amber-400">
                {activeProposal.riskScore != null ? activeProposal.riskScore : '—'}
              </strong>
            </span>
            <span>
              STATUS:{' '}
              <strong className="text-slate-200">{activeProposal.status}</strong>
            </span>
          </div>
        </div>

        <ol className="space-y-2 mb-4">
          {stages.map((stage) => (
            <li
              key={stage.name}
              className="flex items-start gap-2 text-xs font-mono text-slate-300"
            >
              {stage.status === 'completed' ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 mt-0.5 shrink-0" />
              ) : stage.status === 'in_progress' ? (
                <Circle className="w-3.5 h-3.5 text-cyan-400 mt-0.5 shrink-0 animate-pulse" />
              ) : (
                <Circle className="w-3.5 h-3.5 text-slate-600 mt-0.5 shrink-0" />
              )}
              <div>
                <div className="font-semibold text-slate-200">{stage.name}</div>
                <div className="text-[11px] text-slate-500">{stage.desc}</div>
              </div>
            </li>
          ))}
        </ol>
      </div>

      {activeProposal.status === 'deliberating' && (
        <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-800">
          <Button size="sm" variant="cyber" onClick={handleAuthorize} className="text-[11px]">
            Authorize
          </Button>
          <Button size="sm" variant="danger" onClick={handleQuarantine} className="text-[11px]">
            <XCircle className="w-3 h-3 mr-1 inline" />
            Quarantine
          </Button>
        </div>
      )}
    </Card>
  );
}
