import { BentoGrid, BentoItem } from '../../components/layout/BentoGrid';
import { PageContainer } from '../../components/layout/PageContainer';
import { IncidentCenterHeader } from './IncidentCenterHeader';
import { IncidentStats } from './IncidentStats';
import { IncidentFeed } from './IncidentFeed';
import { SeverityMatrix } from './SeverityMatrix';
import { ResponseTimeMetrics } from './ResponseTimeMetrics';
import { EnterpriseFilterBar } from '../../components/ui/EnterpriseFilterBar';

export function IncidentCenterPage() {
  return (
    <PageContainer>
      <IncidentCenterHeader />

      <EnterpriseFilterBar searchPlaceholder="Filter SEV-1 incidents, active outages, correlation IDs or post-mortems..." />

      {/* Stats row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <IncidentStats />
      </div>

      {/* Bento Grid */}
      <BentoGrid>
        {/* Hero: Live Incident Feed & Triage Queue */}
        <BentoItem span="hero">
          <IncidentFeed />
        </BentoItem>

        {/* Severity Donut Breakdown */}
        <BentoItem span="tall-3">
          <SeverityMatrix />
        </BentoItem>

        {/* Response Time Metrics */}
        <BentoItem span="tall-3">
          <ResponseTimeMetrics />
        </BentoItem>
      </BentoGrid>
    </PageContainer>
  );
}

