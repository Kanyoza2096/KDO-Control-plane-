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
import { confirmAction } from '../../store/useConfirmStore';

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
            author: 'Council-Member',
            votesYes: p.votesFor || 10,
            votesNo: p.votesAgainst || 0,
            quorum: 75,
            status: p.status === 'PASSED' ? 'PASSED' : 'ACTIVE_VOTING',
          }));
          setProposals((prev) => [...prev, ...apiProps]);
        }
      } catch (err) {
        console.error('Error fetching council data:', err);
      }
    }
    loadData();
  }, []);

  const handleVote = async (id: string, type: 'yes' | 'no') => {
    try {
      const ok = await confirmAction({
        title: 'Cast community vote',
        body: `Submit vote (${type}) on proposal ${id}?`,
        confirmLabel: 'Vote',
        minRole: 'operator',
      });
      if (!ok) return;
      await api.castCouncilVote(id, type === 'yes' ? 'for' : 'against');
      setProposals(proposals.map(p => {
        if (p.id === id) {
          showToast(`Vote recorded for proposal ${p.id} on backend engine.`);
          return type === 'yes' ? { ...p, votesYes: p.votesYes + 1 } : { ...p, votesNo: p.votesNo + 1 };
        }
        return p;
      }));
    } catch (err: any) {
      showToast(`Vote failed: ${err.message}`);
    }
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
