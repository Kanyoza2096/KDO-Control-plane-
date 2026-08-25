import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { useStore } from '../../store/useStore';
import { AlertTriangle, CheckSquare, ShieldX, Terminal } from 'lucide-react';

export function DissentPanel() {
  const { activeProposal, showToast } = useStore();

  return (
    <Card className="w-full justify-between">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-amber-400" />
          <h3 className="text-sm font-bold font-mono text-white tracking-wide uppercase">
            Active Dissent Arguments &amp; Mitigations
          </h3>
        </div>
        <Badge variant="warning" size="sm">
          {activeProposal.dissentPoints.length} DISSENT ITEMS LOGGED
        </Badge>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-3">
        {activeProposal.dissentPoints.map((dissent, idx) => (
          <div
            key={idx}
            className="p-3 rounded-xl bg-amber-950/20 border border-amber-500/30 text-xs font-mono"
          >
            <div className="flex items-center gap-2 text-amber-300 font-bold mb-1">
              <ShieldX className="w-3.5 h-3.5" />
              <span>Dissent Argument #{idx + 1}</span>
            </div>
            <p className="text-slate-300 text-[11px] leading-relaxed mb-2">
              {dissent}
            </p>
            <div className="flex items-center justify-between pt-1.5 border-t border-amber-500/20 text-[10px]">
              <span className="text-slate-400">Mitigation: Enforce Ring Buffer Clamp</span>
              <button
                onClick={() => showToast(`Applied cryptographic mitigation rule for Dissent #${idx + 1}`)}
                className="text-amber-400 hover:text-amber-300 font-bold underline cursor-pointer"
              >
                Apply Guardrail
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs font-mono">
        <div className="flex items-center gap-2 text-slate-400">
          <Terminal className="w-4 h-4 text-sky-400" />
          <span>GOVERNANCE PROTOCOL: <strong>KDO-RFC-702-STRICT</strong></span>
        </div>
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => showToast('Dispatched verification proofs to 12 observer oracles.')}
            className="text-[11px] py-1 px-3"
            leftIcon={<CheckSquare className="w-3 h-3" />}
          >
            Dispatch Proofs
          </Button>
        </div>
      </div>
    </Card>
  );
}
