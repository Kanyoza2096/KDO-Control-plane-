import { BentoGrid, BentoItem } from '../../components/layout/BentoGrid';
import { PageContainer } from '../../components/layout/PageContainer';
import { CouncilHeader } from './CouncilHeader';
import { CouncilStats } from './CouncilStats';
import { DecisionPipeline } from './DecisionPipeline';
import { CouncilMemberGrid } from './CouncilMemberGrid';
import { ConsensusMeter } from './ConsensusMeter';
import { DissentPanel } from './DissentPanel';

export function CouncilDecisionCenterPage() {
  return (
    <PageContainer>
      <CouncilHeader />

      {/* Stats row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <CouncilStats />
      </div>

      {/* Bento Grid */}
      <BentoGrid>
        {/* Hero: Decision Pipeline (spans 2x3) */}
        <BentoItem span="hero">
          <DecisionPipeline />
        </BentoItem>

        {/* Medium: Council Member Grid with live voting */}
        <BentoItem span="tall-3">
          <CouncilMemberGrid />
        </BentoItem>

        {/* Medium: Consensus Meter */}
        <BentoItem span="tall-3">
          <ConsensusMeter />
        </BentoItem>

        {/* Wide: Dissent Panel & Action Authorization */}
        <BentoItem span="wide-2">
          <DissentPanel />
        </BentoItem>
      </BentoGrid>
    </PageContainer>
  );
}
