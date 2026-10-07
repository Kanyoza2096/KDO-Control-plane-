import { BentoGrid, BentoItem } from '../../components/layout/BentoGrid';
import { PageContainer } from '../../components/layout/PageContainer';
import { UniversalSwitchHeader } from './UniversalSwitchHeader';
import { UniversalSwitchStats } from './UniversalSwitchStats';
import { PowerGridCanvas } from './PowerGridCanvas';
import { SwitchMatrix } from './SwitchMatrix';
import { LoadBalancer } from './LoadBalancer';
import { EnterpriseFilterBar } from '../../components/ui/EnterpriseFilterBar';

export function UniversalSwitchPage() {
  return (
    <PageContainer>
      <UniversalSwitchHeader />

      <EnterpriseFilterBar searchPlaceholder="Filter grid circuits, power buses, load distribution, or relay switches..." />

      {/* Stats row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <UniversalSwitchStats />
      </div>

      {/* Bento Grid */}
      <BentoGrid>
        {/* Hero: Power Grid Schematic Canvas */}
        <BentoItem span="hero">
          <PowerGridCanvas />
        </BentoItem>

        {/* Breaker control matrix */}
        <BentoItem span="tall-3">
          <SwitchMatrix />
        </BentoItem>

        {/* Load balancer bar distribution */}
        <BentoItem span="tall-3">
          <LoadBalancer />
        </BentoItem>
      </BentoGrid>
    </PageContainer>
  );
}

