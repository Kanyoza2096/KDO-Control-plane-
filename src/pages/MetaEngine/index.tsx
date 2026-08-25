import { BentoGrid, BentoItem } from '../../components/layout/BentoGrid';
import { PageContainer } from '../../components/layout/PageContainer';
import { MetaEngineHeader } from './MetaEngineHeader';
import { EngineStats } from './EngineStats';
import { OrchestrationTopology } from './OrchestrationTopology';
import { BottleneckDetection } from './BottleneckDetection';
import { ResourceHeatmap } from './ResourceHeatmap';
import { EnterpriseFilterBar } from '../../components/ui/EnterpriseFilterBar';

export function MetaEnginePage() {
  return (
    <PageContainer>
      <MetaEngineHeader />

      <EnterpriseFilterBar searchPlaceholder="Filter eBPF threads, kernel workers, CPU NUMA nodes, or bottleneck traces..." />

      {/* Stats row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <EngineStats />
      </div>

      {/* Bento Grid */}
      <BentoGrid>
        {/* Hero: Orchestration Topology */}
        <BentoItem span="hero">
          <OrchestrationTopology />
        </BentoItem>

        {/* Bottleneck latency chart */}
        <BentoItem span="tall-3">
          <BottleneckDetection />
        </BentoItem>

        {/* 24-Core Heatmap */}
        <BentoItem span="tall-3">
          <ResourceHeatmap />
        </BentoItem>
      </BentoGrid>
    </PageContainer>
  );
}

