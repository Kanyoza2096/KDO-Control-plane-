import { BentoGrid, BentoItem } from '../../components/layout/BentoGrid';
import { PageContainer } from '../../components/layout/PageContainer';
import { DirectorHeader } from './DirectorHeader';
import { DirectorStats } from './DirectorStats';
import { SolarSystemOrbit } from './SolarSystemOrbit';
import { SubsystemStatusGrid } from './SubsystemStatusGrid';
import { HealthMetrics } from './HealthMetrics';
import { EnterpriseFilterBar } from '../../components/ui/EnterpriseFilterBar';

export function DirectorPage() {
  return (
    <PageContainer>
      <DirectorHeader />

      <EnterpriseFilterBar searchPlaceholder="Filter orbital subsystems, edge satellites, or telemetry channels..." />

      {/* Stats row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <DirectorStats />
      </div>

      {/* Bento Grid */}
      <BentoGrid>
        {/* Hero: Interactive Solar System / Orbital Map */}
        <BentoItem span="hero">
          <SolarSystemOrbit />
        </BentoItem>

        {/* Subsystem status list */}
        <BentoItem span="tall-3">
          <SubsystemStatusGrid />
        </BentoItem>

        {/* Diagnostic inspector gauge */}
        <BentoItem span="tall-3">
          <HealthMetrics />
        </BentoItem>
      </BentoGrid>
    </PageContainer>
  );
}

