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

export function CommunityCouncilPage() {
  const { showToast } = useStore();
  const [proposals, setProposals] = useState<Proposal[]>([]);

  useEffect(() => {
    async function loadData() {
      try {
        const histRes = await api.getCouncilHistory();
        if (histRes?.proposals) {
          const apiProps: Proposal[] = histRes.proposals.map((p: any) => ({
            id: p.id,
            title: p.title,
            author: String(p.author ?? p.created_by ?? '—'),
            votesYes: Number.isFinite(Number(p.votesFor)) ? Number(p.votesFor) : 0,
            votesNo: Number.isFinite(Number(p.votesAgainst)) ? Number(p.votesAgainst) : 0,
            quorum: Number.isFinite(Number(p.quorum)) ? Number(p.quorum) : 0,
            status: p.status === 'PASSED' ? 'PASSED' : String(p.status ?? 'UNKNOWN'),
          }));
          setProposals((prev) => {
            const byId = new Map(prev.map((proposal) => [proposal.id, proposal]));
            for (const proposal of apiProps) byId.set(proposal.id, proposal);
            return Array.from(byId.values());
          });
        }
      } catch (err) {
        console.error('Error fetching council data:', err);
      }
    }
    loadData();
  }, []);

  const handleVote = async (id: string, _type: 'yes' | 'no') => {
    showToast(`Voting for ${id} is unavailable: the backend exposes council-wide vote execution, not an individual member vote contract.`);
  };

  const handleNewProposal = () => {
    showToast('RFC Proposal draft editor initialized');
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
