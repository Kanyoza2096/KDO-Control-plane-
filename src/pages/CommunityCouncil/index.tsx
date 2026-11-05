import { useState, useEffect } from 'react';
import { PageContainer } from '../../components/layout/PageContainer';
import { BentoGrid, BentoItem } from '../../components/layout/BentoGrid';
import { useStore } from '../../store/useStore';
import { CommunityCouncilHeader } from './CommunityCouncilHeader';
import { CommunityStats } from './CommunityStats';
import { ProposalList } from './ProposalList';
import { QuorumOverview } from './QuorumOverview';
import { Proposal } from './types';
import { api } from '../../lib/apiClient';
import { EnterpriseFilterBar } from '../../components/ui/EnterpriseFilterBar';
import { runGovernedCommand } from '../../lib/controlPlaneCommands';

export function CommunityCouncilPage() {
  const { showToast } = useStore();
  const [proposals, setProposals] = useState<Proposal[]>([]);

  const loadData = async () => {
      try {
        const histRes = await api.getCouncilHistory();
        const rawProposals = Array.isArray(histRes) ? histRes : (histRes?.proposals ?? histRes?.data?.proposals);
        if (Array.isArray(rawProposals)) {
          const apiProps: Proposal[] = rawProposals.map((p: any) => ({
            id: p.id,
            title: p.title,
            author: String(p.author ?? p.created_by ?? '—'),
            votesYes: Number.isFinite(Number(p.votesFor)) ? Number(p.votesFor) : 0,
            votesNo: Number.isFinite(Number(p.votesAgainst)) ? Number(p.votesAgainst) : 0,
            quorum: Number.isFinite(Number(p.quorum)) ? Number(p.quorum) : 0,
            status: ['PASSED', 'ACTIVE_VOTING', 'QUEUED'].includes(String(p.status ?? '').toUpperCase()) ? String(p.status).toUpperCase() as Proposal['status'] : 'UNKNOWN',
          }));
          // The backend response is authoritative: replace the collection rather than
          // merging it into prior state, which could leave deleted/stale proposals visible.
          setProposals(apiProps);
        } else {
          // Do not keep stale proposals when the backend returns an unrecognized shape.
          setProposals([]);
        }
      } catch (err) {
        console.error('Error fetching community data:', err);
        showToast('Community data could not be loaded from the backend.');
      }
  };

  useEffect(() => { void loadData(); }, []);

  const handleVote = async (id: string, type: 'yes' | 'no') => {
    try {
      const result = await runGovernedCommand('council.vote', { proposal_id: id, vote: type === 'yes' ? 'for' : 'against' });
      if (!result.ok) throw new Error(result.message || 'The backend did not confirm the vote.');
      showToast(`Vote submitted for proposal ${id}.`);
      await loadData();
    } catch (cause: any) {
      showToast(`Vote failed: ${cause?.message || 'backend rejected the vote'}`);
    }
  };

  const handleNewProposal = () => {
    showToast('Proposal submission is unavailable: no individual proposal-create API contract is exposed to this page.');
  };

  return (
    <PageContainer>
      <CommunityCouncilHeader onNewProposal={handleNewProposal} />

      <EnterpriseFilterBar searchPlaceholder="Filter RFC proposals, council votes, quorum thresholds or author credentials..." />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <CommunityStats />
      </div>

      <BentoGrid>
        <BentoItem span="hero">
          <ProposalList proposals={proposals} onVote={handleVote} />
        </BentoItem>

        <BentoItem span="tall-3">
          <QuorumOverview />
        </BentoItem>
      </BentoGrid>
    </PageContainer>
  );
}
