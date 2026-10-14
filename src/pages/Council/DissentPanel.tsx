import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { AwaitingTelemetry } from '../../components/ui/AwaitingTelemetry';
import { useStore } from '../../store/useStore';
import { AlertTriangle, ShieldX } from 'lucide-react';

export function DissentPanel() {
  const activeProposal = useStore((s) => s.activeProposal);
  const authorizeProposal = useStore((s) => s.authorizeProposal);
  const quarantineProposal = useStore((s) => s.quarantineProposal);
  const showToast = useStore((s) => s.showToast);

  if (!activeProposal) {
    return (
      <Card className="w-full">
        <div className="flex items-center gap-2 mb-2">
          <AlertTriangle className="w-4 h-4 text-amber-400" />
          <h3 className="text-sm font-bold font-mono text-white tracking-wide uppercase">
            Dissent & authorization
          </h3>
        </div>
        <AwaitingTelemetry
          label="No active proposal"
          detail="Dissent points appear when a proposal is loaded"
          className="border-0 bg-transparent py-8"
        />
      </Card>
    );
  }

  const points = activeProposal.dissentPoints || [];

  return (
    <Card className="w-full justify-between">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-amber-400" />
          <h3 className="text-sm font-bold font-mono text-white tracking-wide uppercase">
            Dissent & authorization
          </h3>
        </div>
        <Badge variant={points.length ? 'warning' : 'default'} size="sm">
          {points.length} DISSENT ITEMS
        </Badge>
      </div>

      {points.length === 0 ? (
        <p className="text-xs font-mono text-slate-500 mb-3">
          No dissent points recorded for this proposal.
        </p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-3">
          {points.map((dissent, idx) => (
            <div
              key={idx}
              className="p-3 rounded-xl bg-amber-950/20 border border-amber-500/30 text-xs font-mono"
            >
              <div className="flex items-center gap-2 text-amber-300 font-bold mb-1">
                <ShieldX className="w-3.5 h-3.5" />
                <span>Dissent #{idx + 1}</span>
              </div>
              <p className="text-slate-300 text-[11px] leading-relaxed">{dissent}</p>
            </div>
          ))}
        </div>
      )}

      <div className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs font-mono">
        <span className="text-slate-400">
          Owner actions require successful backend ack
        </span>
        <div className="flex gap-2">
          <Button
            size="sm"
            variant="cyber"
            className="text-[11px]"
            onClick={async () => {
              try {
                await authorizeProposal();
              } catch (e: any) {
                showToast(`Authorize FAILED: ${e?.message || 'error'}`);
              }
            }}
          >
            Authorize proposal
          </Button>
          <Button
            size="sm"
            variant="danger"
            className="text-[11px]"
            onClick={async () => {
              try {
                await quarantineProposal();
              } catch (e: any) {
                showToast(`Quarantine FAILED: ${e?.message || 'error'}`);
              }
            }}
          >
            Quarantine
          </Button>
        </div>
      </div>
    </Card>
  );
}
