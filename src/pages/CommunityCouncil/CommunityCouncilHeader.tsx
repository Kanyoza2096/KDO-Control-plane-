import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Users, Plus, ShieldCheck } from 'lucide-react';
import { useStore } from '../../store/useStore';

interface CommunityCouncilHeaderProps {
  onNewProposal: () => void;
}

export function CommunityCouncilHeader({ onNewProposal }: CommunityCouncilHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2 font-mono">
          <Users className="w-5 h-5 text-cyan-400" />
          COMMUNITY
        </h1>
        <p className="text-xs text-slate-400 font-mono mt-0.5">
          Community proposals and activity available from the backend. Voting and proposal submission are enabled only when an individual-user mutation contract is available.
        </p>
      </div>

      <div className="flex items-center gap-2">
        <Badge variant="outline" size="md">
          Live backend records
        </Badge>
        <Button variant="primary" size="sm" onClick={onNewProposal} icon={<Plus className="w-3.5 h-3.5" />}>
          New Proposal
        </Button>
      </div>
    </div>
  );
}
