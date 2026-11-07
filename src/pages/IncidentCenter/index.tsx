import { BentoGrid, BentoItem } from '../../components/layout/BentoGrid';
import { PageContainer } from '../../components/layout/PageContainer';
import { IncidentCenterHeader } from './IncidentCenterHeader';
import { IncidentStats } from './IncidentStats';
import { IncidentFeed } from './IncidentFeed';
import { SeverityMatrix } from './SeverityMatrix';
import { ResponseTimeMetrics } from './ResponseTimeMetrics';

export function IncidentCenterPage() {
  return (
    <PageContainer>
      <div className="kdo-phase8-incidents">
      <IncidentCenterHeader />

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
      </div>
    </PageContainer>
  );
}

