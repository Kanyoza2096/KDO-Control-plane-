import { BentoGrid, BentoItem } from '../../components/layout/BentoGrid';
import { PageContainer } from '../../components/layout/PageContainer';
import { AIBrainHeader } from './AIBrainHeader';
import { BrainStats } from './BrainStats';
import { NeuralNetworkViz } from './NeuralNetworkViz';
import { ModelPerformance } from './ModelPerformance';
import { TrainingProgress } from './TrainingProgress';
import { EnterpriseFilterBar } from '../../components/ui/EnterpriseFilterBar';

export function AIBrainPage() {
  return (
    <PageContainer className="elite-ai-brain-page">
      <AIBrainHeader />

      <EnterpriseFilterBar searchPlaceholder="Filter decisions, proposals, condition events or workspace AI profiles..." />

      {/* Stats row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <BrainStats />
      </div>

      {/* Bento Grid */}
      <BentoGrid>
        {/* Hero: Neural Network Transformer Topology */}
        <BentoItem span="hero">
          <NeuralNetworkViz />
        </BentoItem>

        {/* Workspace AI profile inventory */}
        <BentoItem span="tall-3">
          <ModelPerformance />
        </BentoItem>

        {/* Training telemetry · unavailable until backend exposure */}
        <BentoItem span="tall-3">
          <TrainingProgress />
        </BentoItem>
      </BentoGrid>
    </PageContainer>
  );
}

