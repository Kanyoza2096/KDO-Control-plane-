import { BentoGrid, BentoItem } from '../../components/layout/BentoGrid';
import { PageContainer } from '../../components/layout/PageContainer';
import { DashboardHeader } from './DashboardHeader';
import { DashboardStats } from './DashboardStats';
import { DashboardCharts } from './DashboardCharts';
import { DashboardResourceDonut } from './DashboardResourceDonut';
import { DashboardActivity } from './DashboardActivity';
import { DashboardWorkflowsTable } from './DashboardWorkflowsTable';
import { EnterpriseFilterBar } from '../../components/ui/EnterpriseFilterBar';
import { CommandDeck } from './CommandDeck';
import { ObservabilityWall } from './ObservabilityWall';

export function DashboardPage() {
  return (
    <PageContainer>
      <DashboardHeader />

      <CommandDeck />

      {/* Datadog/Prometheus Style High-Density Telemetry Filter Bar */}
      <EnterpriseFilterBar searchPlaceholder="Filter node telemetry, edge services, or trace IDs..." />

      <ObservabilityWall />

      {/* Top 4 Stat Cards Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <DashboardStats />
      </div>

      {/* Flagship Bento Grid */}
      <BentoGrid>
        {/* Hero Area Chart */}
        <BentoItem span="hero">
          <DashboardCharts />
        </BentoItem>

        {/* Donut Chart: Resource Allocation */}
        <BentoItem span="tall">
          <DashboardResourceDonut />
        </BentoItem>

        {/* Activity Feed */}
        <BentoItem span="tall">
          <DashboardActivity />
        </BentoItem>

        {/* Wide Data Table for Active Workflows */}
        <BentoItem span="wide-2">
          <DashboardWorkflowsTable />
        </BentoItem>
      </BentoGrid>
    </PageContainer>
  );
}

