import { useState } from 'react';
import { PageContainer } from '../../components/layout/PageContainer';
import { BentoGrid, BentoItem } from '../../components/layout/BentoGrid';
import { useStore } from '../../store/useStore';
import { WorkflowRunsHeader } from './WorkflowRunsHeader';
import { WorkflowRunsStats } from './WorkflowRunsStats';
import { RunsList } from './RunsList';
import { DAGLatencyChart } from './DAGLatencyChart';
import { RunItem } from './types';

export function WorkflowRunsPage() {
  const { showToast } = useStore();
  const [runs, setRuns] = useState<RunItem[]>([]);

  const handleRefresh = () => {
    showToast('Workflow execution ledger refreshed');
  };

  const handleReplay = (id: string) => {
    showToast(`Replaying DAG execution for run ${id}...`);
  };

  return (
    <PageContainer>
      <WorkflowRunsHeader onRefresh={handleRefresh} />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <WorkflowRunsStats />
      </div>

      <BentoGrid>
        <BentoItem span="hero">
          <RunsList runs={runs} onReplay={handleReplay} />
        </BentoItem>

        <BentoItem span="tall-3">
          <DAGLatencyChart />
        </BentoItem>
      </BentoGrid>
    </PageContainer>
  );
}
