import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { useStore } from '../../store/useStore';
import { Vote, ShieldCheck, RefreshCw } from 'lucide-react';

export function CouncilHeader() {
  const { activeProposal, showToast } = useStore();

  return (
    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-slate-800/80">
      <div>
        <div className="flex items-center gap-2.5">
          <h1 className="text-xl md:text-2xl font-bold tracking-tight text-white font-mono flex items-center gap-2">
            <Vote className="w-6 h-6 text-purple-400" />
            COUNCIL DECISION CENTER
          </h1>
          <Badge variant={activeProposal.status === 'approved' ? 'success' : 'purple'} liveDot>
            {activeProposal.status === 'approved' ? 'QUORUM APPROVED' : 'DELIBERATION IN PROGRESS'}
          </Badge>
        </div>
        <p className="text-xs text-slate-400 font-mono mt-0.5">
          Autonomous AI Governance, Cryptographic Multi-Party Signatures &amp; Alignment Enforcers
        </p>
      </div>

      <div className="flex items-center gap-2.5">
        <Button
          variant="outline"
          size="sm"
          onClick={() => showToast('Refreshed ZK-SNARK ledger validation signatures.')}
          leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
          className="text-xs font-mono"
        >
          Verify Ledger
        </Button>
        <Button
          variant="cyber"
          size="sm"
          onClick={() => showToast('All 4 Council Nodes authenticated with hardware enclave keys.')}
          leftIcon={<ShieldCheck className="w-3.5 h-3.5" />}
          className="text-xs font-mono"
        >
          Enclave Keys OK
        </Button>
      </div>
    </div>
  );
}
