import { BentoGrid, BentoItem } from '../../components/layout/BentoGrid';
import { PageContainer } from '../../components/layout/PageContainer';
import { UniversalSwitchHeader } from './UniversalSwitchHeader';
import { UniversalSwitchStats } from './UniversalSwitchStats';
import { PowerGridCanvas } from './PowerGridCanvas';
import { SwitchMatrix } from './SwitchMatrix';
import { LoadBalancer } from './LoadBalancer';
import { EnterpriseFilterBar } from '../../components/ui/EnterpriseFilterBar';
import { GovernedActionLaunchpad } from './GovernedActionLaunchpad';

export function UniversalSwitchPage() {
  return (
    <PageContainer>
      <UniversalSwitchHeader />

      <div className="my-4"><GovernedActionLaunchpad /></div>

      <EnterpriseFilterBar searchPlaceholder="Filter action events, completed jobs, failures or reflex activity..." />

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

